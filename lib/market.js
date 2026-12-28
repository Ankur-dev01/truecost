import { tavilyFetch } from "./keys.js";
// Real second-hand market prices for this exact model, today:
//  - used:   what owners are asking on OLX / Quikr
//  - buyback: what Cashify offers when you sell ("Get up to ₹…")
//  - refurb: what refurbished units cost on Cashify / Amazon Renewed / Flipkart
// These anchor our resale curve to reality instead of a generic estimate.
import { matchScore, cleanQuery, extractRupees } from "./prices";

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
};

// On catalogue pages many products are listed; find the price right after OUR model's name.
export function priceNearModel(text, query) {
  const lines = String(text || "").split(/\n|(?<=Refurbished)|(?<=Renewed)/);
  for (let i = 0; i < lines.length; i++) {
    if (matchScore(query, lines[i]) >= 0.75) {
      const after = lines.slice(i, i + 6).join(" ").slice(0, 400);
      const am = extractRupees(after).filter((n) => n >= 2000);
      if (am.length) return am[0];
    }
  }
  return 0;
}

async function search(body, key) {
  try {
    const res = await tavilyFetch("https://api.tavily.com/search", {
      signal: AbortSignal.timeout(10000), method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) return [];
    return (await res.json()).results || [];
  } catch { return []; }
}

export async function searchMarket(rawQuery, key) {
  if (!key) return null;
  const q = cleanQuery(rawQuery);
  const [usedRes, refurbRes] = await Promise.all([
    search({ query: `${q} used second hand price`, max_results: 8, include_domains: ["olx.in", "quikr.com", "cashify.in"] }, key),
    search({ query: `${q} refurbished price`, max_results: 8, include_domains: ["cashify.in", "amazon.in", "flipkart.com"] }, key),
  ]);
  const used = [], buyback = [], refurb = [];
  for (const r of [...usedRes, ...refurbRes]) {
    const url = String(r.url || "");
    const text = `${r.title}\n${r.content || ""}`;
    const titleMatch = matchScore(q, r.title + " " + url) >= 0.6;
    const p = titleMatch ? (extractRupees(text).find((n) => n >= 2000) || 0) : priceNearModel(r.content, q);
    if (!p) continue;
    if (/\/s\?k=|\/search\?|\/s\/|[?&]q=/.test(url)) continue; // search-result pages show NEW prices, skip
    const item = { amount: p, url, title: r.title };
    if (/cashify\.in\/sell-old|get up ?to/i.test(url + " " + text.slice(0, 200))) buyback.push(item);
    else if (/cashify\.in\/buy-refurbished/.test(url) || (/\/dp\/|\/p\/itm/.test(url) && /renewed|refurbished/i.test(r.title))) refurb.push(item);
    else if (/olx\.in|quikr\.com/.test(url)) used.push(item);
  }
  const dedupe = (a) => { const s = new Set(); return a.filter((x) => !s.has(x.url) && s.add(x.url)); };
  // Drop outliers (accessories, a different cheaper laptop on the same OLX page, etc.)
  const all = [...used, ...buyback, ...refurb].map((x) => x.amount);
  const mid = median(all);
  const sane = (a) => (mid ? a.filter((x) => x.amount >= mid * 0.55 && x.amount <= mid * 1.6) : a);
  const U = sane(dedupe(used)), B = sane(dedupe(buyback)), R = sane(dedupe(refurb)).sort((a, b) => a.amount - b.amount);
  const out = {
    used: U.length ? { value: Math.round(median(U.map((x) => x.amount))), n: U.length, sources: U.slice(0, 3) } : null,
    buyback: B.length ? { value: Math.round(median(B.map((x) => x.amount))), n: B.length, sources: B.slice(0, 2) } : null,
    refurb: R.length ? { value: R[0].amount, n: R.length, best: R[0], sources: R.slice(0, 3) } : null,
  };
  // What an owner can realistically get by selling today (asking prices on OLX are a bit optimistic;
  // Cashify "up to" quotes assume perfect condition).
  const est = [];
  if (out.used) est.push(out.used.value * 0.92);
  if (out.buyback) est.push(out.buyback.value * 0.9);
  if (!est.length && out.refurb) est.push(out.refurb.value * 0.72);
  out.sellNow = est.length ? Math.round(median(est)) : null;
  // You can't sell for more than a refurbisher charges for the same phone after fixing it up.
  if (out.sellNow && out.refurb && out.sellNow > out.refurb.value * 0.9) out.sellNow = Math.round(out.refurb.value * 0.85);
  console.log(`market "${q}": used=${out.used?.value || "-"}(${U.length}) buyback=${out.buyback?.value || "-"}(${B.length}) refurb=${out.refurb?.value || "-"}(${R.length}) sellNow=${out.sellNow || "-"}`);
  return out;
}

// Re-shape a resale curve so that it passes through what the model actually sells for today.
// curve = % of NEW price kept at age 0..5; age = years since launch; launchPrice in ₹.
export function anchorCurve(curve, { sellNow, age, price, launchPrice }) {
  if (!sellNow || !(age >= 0.4) || !price) return null;
  const f = (t) => {
    if (t <= 5) { const lo = Math.floor(t), hi = Math.ceil(t); return lo === hi ? curve[lo] : curve[lo] + (curve[hi] - curve[lo]) * (t - lo); }
    const r = curve[5] / Math.max(1, curve[4]);
    return curve[5] * Math.pow(r, t - 5);
  };
  const base = f(age);
  if (!base) return null;
  const out = [100];
  for (let k = 1; k <= 5; k++) {
    const v = sellNow * (f(age + k) / base);
    out.push(Math.max(1, Math.min(95, Math.round((v / price) * 100))));
  }
  for (let k = 2; k <= 5; k++) out[k] = Math.min(out[k], out[k - 1]); // never goes up
  return out;
}
