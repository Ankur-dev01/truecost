import { tavilyFetch } from "./keys.js";
// "Buy it new" offers we can stand behind:
//  1) the link must be an actual PRODUCT page on a store (not a search or category page),
//  2) its title must be this exact model AND variant (same storage, no Pro/Ultra/Plus mix-ups),
//  3) we re-read that page right now and only show the price we find there.
// Anything we can't verify is dropped — fewer offers beats wrong offers.
import { matchScore, cleanQuery } from "./prices";
import { priceFromText, titleFromText } from "./pagePrice";
import { storeName } from "./links";

const PRODUCT_PAGE = [
  [/amazon\.in/, /\/(dp|gp\/product)\/[A-Z0-9]{10}/i],
  [/flipkart\.com/, /\/p\/itm/i],
  [/croma\.com/, /\/p\/\d+/i],
  [/reliancedigital\.in/, /\/(product|p)\//i],
  [/vijaysales\.com/, /\/p\//i],
  [/tatacliq\.com/, /\/p-mp/i],
  [/jiomart\.com/, /\/p\//i],
];

export function isProductPage(url) {
  const u = String(url || "");
  return PRODUCT_PAGE.some(([h, p]) => h.test(u) && p.test(u));
}

const glue = (s) => String(s || "").toLowerCase().replace(/(\d+)\s*(gb|tb)\b/g, "$1$2");

// Same model and the same storage variant
export function sameVariant(query, title) {
  if (matchScore(query, title) < 0.75) return false;
  const want = glue(query).match(/\b\d+(gb|tb)\b/g) || [];
  const have = glue(title).match(/\b\d+(gb|tb)\b/g) || [];
  // every storage size in the query must appear in the listing (e.g. "2tb" must not match a 256GB listing)
  return want.every((w) => have.includes(w));
}

// Look for this product directly on the stores (not just on price-comparison sites)
async function storeSearch(q, key) {
  try {
    const res = await tavilyFetch("https://api.tavily.com/search", {
      signal: AbortSignal.timeout(10000), method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query: q, max_results: 10, include_domains: ["flipkart.com", "amazon.in", "croma.com", "reliancedigital.in", "vijaysales.com", "tatacliq.com", "jiomart.com"] }),
    });
    if (!res.ok) return [];
    return ((await res.json()).results || []).map((r) => ({ url: r.url, title: r.title }));
  } catch { return []; }
}

export async function verifiedOffers({ query, altQuery, pages, here, refPrice, key }) {
  const q = cleanQuery(query);
  const offers = [];
  if (here?.url && here?.price) offers.push({ store: storeName(here.url), url: here.url, price: here.price, here: true, verified: true });
  if (!key) return offers;

  const seenStore = new Set(offers.map((o) => o.store));
  const candidates = [];
  const found = await storeSearch(q, key);
  // a listing counts if it matches either the page title or the clean model name
  const matches = (title) => sameVariant(query, title) || (altQuery && sameVariant(altQuery, title));
  for (const p of [...(pages || []), ...found]) {
    const store = storeName(p.url);
    if (seenStore.has(store) || !isProductPage(p.url) || !matches(p.title)) continue;
    seenStore.add(store);
    candidates.push(p);
    if (candidates.length >= 4) break;
  }
  if (!candidates.length) return offers;

  try {
    const res = await tavilyFetch("https://api.tavily.com/extract", {
      signal: AbortSignal.timeout(15000), method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ urls: candidates.map((c) => c.url), extract_depth: "basic" }),
    });
    if (!res.ok) return offers;
    const d = await res.json();
    const hint = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    for (const r of d.results || []) {
      const raw = String(r.raw_content || "");
      if (!raw) continue;
      const title = titleFromText(raw, hint) || candidates.find((c) => c.url === r.url)?.title || "";
      if (!matches(title)) continue;
      const price = priceFromText(raw, title);
      if (!price || (refPrice && Math.abs(price - refPrice) / refPrice > 0.35)) continue;
      offers.push({ store: storeName(r.url), url: r.url, price, verified: true });
    }
  } catch (e) { console.log("offer verify error", String(e.message).slice(0, 80)); }
  console.log(`offers "${q}": ${found.length} store results, ${candidates.length} candidates, ${offers.length} verified`);
  return offers.sort((a, b) => a.price - b.price);
}
