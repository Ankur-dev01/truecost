import { tavilyFetch } from "./keys.js";
// Finds the CURRENT selling price from real Indian price pages instead of letting the AI guess.
// 1) Search only trusted price/store sites. 2) Keep results whose title matches the product.
// 3) Pull every ₹ amount out of the page text. 4) Take a robust middle value.

export const PRICE_SITES = [
  "smartprix.com", "91mobiles.com", "mysmartprice.com", "pricehistory.app", "price-history.in",
  "amazon.in", "flipkart.com", "croma.com", "reliancedigital.in", "vijaysales.com", "pricebaba.com", "gadgets360.com",
];

const STOP = new Set(["the", "with", "and", "for", "in", "of", "a", "an", "inch", "cm", "new", "latest", "buy", "online", "price", "india"]);

// "Samsung Galaxy S25 5G (Navy, 12GB RAM, 256GB) with Galaxy AI | ..." -> "Samsung Galaxy S25 5G"
export function cleanQuery(q) {
  const raw = String(q || "");
  const base = raw.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").split(/[|]| with /i)[0].replace(/[,:]/g, " ")
    .replace(/\b\d+(\.\d+)?\s*(-\s*)?(cm|inch|inches|in\b|"|″|”|'')/gi, " ")   // drop screen sizes like "28.44 cm", 13″, 13-inch
    .replace(/\s+/g, " ").trim();
  const baseG = glue(base).replace(/\b\d+(gb|tb)\b/g, " ").replace(/\b(ram|rom|storage|ssd|wi-fi|wifi|5g|4g)\b/g, " ").replace(/\s+/g, " ").trim();
  const sizes = [...new Set((glue(raw).match(/\b\d+(gb|tb)\b/g) || []))].slice(0, 2);
  const words = baseG.split(" ").slice(0, 7);
  const out = [...words, ...sizes.filter((z) => !words.map((w) => glue(w)).includes(z))].join(" ").trim();
  return out || raw.slice(0, 60);
}

const glue = (s) => String(s || "").toLowerCase().replace(/(\d+)\s*(gb|tb|kg|mah|hz|l)\b/g, "$1$2");

export function tokens(s) {
  return glue(s).replace(/[^a-z0-9.+ ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

// Share of the product's key words that appear in a text (0..1)
export function matchScore(query, text) {
  query = String(query || "").replace(/\b\d+(\.\d+)?\s*(-\s*)?(cm|inch|inches|in\b|"|″|”|'')/gi, " ");
  const q = [...new Set(tokens(query))].slice(0, 10);
  if (!q.length) return 0;
  const t = " " + glue(text).replace(/[^a-z0-9.+ ]+/g, " ").replace(/\s+/g, " ") + " ";
  const has = (w) => t.includes(" " + w + " ");
  const isSpec = (w) => /^\d+(gb|tb|l|kg|g|mah|w|hz|ram|rom)$/.test(w) || /^(ram|rom|storage|ssd|black|white|blue|silver|grey|gray|green|red|gold|navy|titanium|midnight|starlight|graphite|purple|pink|cream|mint|tablet|laptop|smartphone|mobile|phone|notebook|thin|light|smart|wi-fi|wifi|5g|4g|gen|intel|amd|core|ultrabook|television|refrigerator|fridge|washing|machine)$/.test(w);
  // Model numbers (words with digits, e.g. "s10", "m4", "13420h") must ALL match, or it's a different product.
  // Model numbers must ALL match: codes like "s10", "13r", "m4", "i5" or small numbers like "Pad 8", "iPhone 17".
  const isModel = (w) => !isSpec(w) && ((/\d/.test(w) && /[a-z]/.test(w)) || /^\d{1,2}$/.test(w));
  if (q.filter(isModel).some((w) => !has(w))) return 0;
  // Variant check: if the query names a storage size (e.g. 128gb) and the listing names sizes too,
  // the listing must include ours — otherwise it's a different variant with a different price.
  const qSizes = q.filter((w) => /^\d+(gb|tb)$/.test(w));
  const tSizes = (t.match(/\b\d+(gb|tb)\b/g) || []);
  if (qSizes.length && tSizes.length && qSizes.some((w) => !tSizes.includes(w))) return 0;
  const core = q.filter((w) => !isSpec(w) && !/^\d+(\.\d+)?$/.test(w) || isModel(w));
  if (core.length < 2) return 0; // too vague to verify (e.g. "abcd")
  const key = core.slice(0, 4); // brand + model words matter most
  // Different model family: listing says Pro/Ultra/Plus/Max/Lite/FE/Mini/Neo/Edge but our product doesn't
  const VAR = ["pro", "ultra", "plus", "max", "lite", "fe", "mini", "neo", "edge", "air", "prime"];
  if (VAR.some((v) => has(v) && !q.includes(v))) return 0;
  return key.filter(has).length / key.length;
}

export function extractRupees(text) {
  const out = [];
  const re = /(?:₹|rs\.?|inr)\s?([\d,]{3,9})(?:\.\d{1,2})?/gi;
  let m;
  while ((m = re.exec(String(text || "")))) {
    const n = Number(m[1].replace(/,/g, ""));
    if (n >= 500 && n <= 1500000) out.push(n);
  }
  return out;
}

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null;
};

// From many {amount, url, title}, find the cluster of prices that agree with each other.
export function consensusPrice(evidence) {
  if (!evidence.length) return null;
  // first price on each page is usually the listed price for that product
  const perPage = [];
  const seen = new Set();
  for (const e of evidence) if (!seen.has(e.url)) { seen.add(e.url); perPage.push(e); }
  const amounts = perPage.map((e) => e.amount);
  const med = median(amounts);
  // keep values within ±22% of the median, then re-take the median
  const close = perPage.filter((e) => Math.abs(e.amount - med) / med <= 0.22);
  if (!close.length) return null;
  const value = median(close.map((e) => e.amount));
  const confidence = close.length >= 3 ? "high" : close.length === 2 ? "medium" : "low";
  const best = close.slice().sort((a, b) => Math.abs(a.amount - value) - Math.abs(b.amount - value))[0];
  return { value: Math.round(value), confidence, agreeing: close.length, pages: perPage.length, source: best, low: Math.min(...close.map((e) => e.amount)), high: Math.max(...close.map((e) => e.amount)) };
}

export async function searchPrices(rawQuery, key) {
  const query = cleanQuery(rawQuery);
  const run = async (body) => {
    try {
      const res = await tavilyFetch("https://api.tavily.com/search", {
        signal: AbortSignal.timeout(10000),
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) return [];
      const d = await res.json();
      return d.results || [];
    } catch { return []; }
  };
  let results = await run({
    query: `${query} price in India`,
    search_depth: "basic",
    max_results: 8,
    include_domains: PRICE_SITES,
  });
  const usable = (rs) => rs.filter((r) => matchScore(query, r.title + " " + (r.url || "")) >= 0.6 && extractRupees(`${r.title}\n${r.content}`).length);
  if (usable(results).length < 2) {
    // backup: open web search
    const more = await run({ query: `${query} price in India today`, search_depth: "basic", max_results: 8, country: "india" });
    results = [...results, ...more];
  }
  console.log(`price search "${query}": ${results.length} results, ${usable(results).length} usable`);
  const evidence = [];
  const pages = [];
  for (const r of results) {
    const score = matchScore(query, r.title + " " + (r.url || ""));
    if (score < 0.6) continue; // a different product (e.g. the Pro model or an accessory)
    const amounts = extractRupees(`${r.title}\n${r.content}`);
    pages.push({ title: r.title, url: r.url, content: String(r.content || "").slice(0, 600), amounts: amounts.slice(0, 6) });
    if (amounts.length) evidence.push({ amount: amounts[0], url: r.url, title: r.title });
  }
  return { evidence, pages, consensus: consensusPrice(evidence) };
}
