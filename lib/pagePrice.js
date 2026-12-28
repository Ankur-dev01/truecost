// Reads the REAL price and product name from the exact product link the user pasted.
// 1) Fetch the page and read its structured product data (JSON-LD / meta tags) — the same data
//    Google Shopping uses, so it matches what the store shows.
// 2) If the store blocks us, ask Tavily to fetch the page text and read the selling price from it.

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function num(v) {
  if (v === null || v === undefined) return 0;
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function findProducts(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) { node.forEach((n) => findProducts(n, out)); return out; }
  const t = node["@type"];
  const types = Array.isArray(t) ? t : [t];
  if (types.some((x) => /product/i.test(String(x || "")))) out.push(node);
  if (node["@graph"]) findProducts(node["@graph"], out);
  for (const k of ["mainEntity", "itemOffered"]) if (node[k]) findProducts(node[k], out);
  return out;
}

function priceFromOffers(offers) {
  if (!offers) return 0;
  const list = Array.isArray(offers) ? offers : [offers];
  for (const o of list) {
    const p = num(o.price) || num(o.lowPrice) || num(o.priceSpecification?.price) || (o.offers ? priceFromOffers(o.offers) : 0);
    if (p >= 100) return p;
  }
  return 0;
}

export function parseHtml(html) {
  const res = { title: "", price: 0 };
  const scripts = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (const s of scripts) {
    try {
      const data = JSON.parse(s.trim());
      for (const p of findProducts(data)) {
        const price = priceFromOffers(p.offers);
        if (price && !res.price) { res.price = price; res.title = res.title || String(p.name || "").trim(); }
        if (!res.title && p.name) res.title = String(p.name).trim();
      }
    } catch {}
  }
  const meta = (prop) => {
    const m = html.match(new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i")) ||
      html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${prop}["']`, "i"));
    return m ? m[1] : "";
  };
  if (!res.price) res.price = num(meta("product:price:amount")) || num(meta("og:price:amount")) || num(meta("price"));
  if (!res.title) res.title = meta("og:title") || (html.match(/<title>([^<]+)<\/title>/i) || [])[1] || "";
  res.title = res.title.replace(/\s*[|–-]\s*(Buy|Croma|Reliance|Flipkart|Amazon|Vijay).*$/i, "").replace(/&amp;/g, "&").trim();
  return res;
}

// Selling price from page TEXT: first ₹ amount near the top that isn't the MRP, an EMI or a discount.
export function priceFromText(text, title = "") {
  const t = String(text || "");
  let start = 0;
  if (title) {
    const i = t.toLowerCase().indexOf(title.toLowerCase().slice(0, 25));
    if (i >= 0) start = i;
  }
  const win = t.slice(start, start + 4000);
  const re = /(?:₹|rs\.?|inr)\s?([\d,]{3,9})(?:\.\d{1,2})?/gi;
  let m;
  while ((m = re.exec(win))) {
    // only look at text on the SAME line just before the amount (e.g. "MRP: ₹50,000")
    const lineStart = win.lastIndexOf("\n", m.index) + 1;
    const before = win.slice(Math.max(lineStart, m.index - 25), m.index).toLowerCase();
    const rest = win.slice(m.index + m[0].length);
    const after = rest.slice(0, Math.min(20, (rest.indexOf("\n") + 1 || 21) - 1)).toLowerCase();
    if (/mrp|m\.r\.p|save|off|emi|discount|cashback|exchange|was|bank/.test(before)) continue;
    if (/\/\s?mo|per month|month|emi|off\b|cashback/.test(after)) continue;
    const n = Number(m[1].replace(/,/g, ""));
    if (n >= 500 && n <= 1500000) return n;
  }
  return 0;
}

export async function fetchPagePrice(url) {
  // 1) direct
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9", Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
    });
    if (res.ok) {
      const html = (await res.text()).slice(0, 3_000_000);
      const r = parseHtml(html);
      if (r.price) return { ...r, method: "page-data" };
      if (r.title) var titleHint = r.title; // eslint-disable-line no-var
    }
  } catch {}
  // 2) Tavily fetches the page for us
  const key = process.env.TAVILY_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.tavily.com/extract", {
      signal: AbortSignal.timeout(15000),
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ urls: [url], extract_depth: "advanced" }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    const raw = d.results?.[0]?.raw_content || "";
    if (!raw) return null;
    const firstHeading = (raw.match(/^#\s+(.+)$/m) || [])[1] || "";
    const title = (typeof titleHint !== "undefined" && titleHint) || firstHeading;
    const price = priceFromText(raw, title);
    return price ? { title, price, method: "page-text" } : (title ? { title, price: 0, method: "page-text" } : null);
  } catch { return null; }
}
