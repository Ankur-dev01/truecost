import { tavilyFetch, keysFor } from "./keys.js";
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

// Strip tracking junk so stores (and Tavily) see a clean product URL.
export function canonicalUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host.includes("amazon.")) {
      const m = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i);
      if (m) return { url: `https://www.amazon.in/dp/${m[1].toUpperCase()}`, asin: m[1].toUpperCase(), store: "amazon" };
    }
    if (host.includes("flipkart.")) {
      const pid = u.searchParams.get("pid");
      return { url: `https://www.flipkart.com${u.pathname}${pid ? `?pid=${pid}` : ""}`, pid, store: "flipkart" };
    }
    return { url: `${u.origin}${u.pathname}`, store: host };
  } catch { return { url, store: "" }; }
}

const isBlocked = (html) => /captcha|robot check|api-services-support@amazon|access denied|are you a human|pardon our interruption/i.test(html.slice(0, 20000));

function parseAmazon(html) {
  const title = ((html.match(/id="productTitle"[^>]*>\s*([^<]+)</) || [])[1] || "").trim();
  const zone = html.indexOf("corePriceDisplay_desktop_feature_div") >= 0 ? html.slice(html.indexOf("corePriceDisplay_desktop_feature_div"), html.indexOf("corePriceDisplay_desktop_feature_div") + 6000)
    : html.indexOf("corePrice_feature_div") >= 0 ? html.slice(html.indexOf("corePrice_feature_div"), html.indexOf("corePrice_feature_div") + 6000) : "";
  const whole = (zone.match(/priceToPay[\s\S]{0,600}?a-price-whole">([\d,]+)/) || zone.match(/a-price-whole">([\d,]+)/) || [])[1];
  const off = (zone.match(/a-offscreen">\s*₹\s*([\d,]+)/) || [])[1];
  return { title, price: num(whole || off) };
}

export function parseHtml(html) {
  const res = { title: "", price: 0 };
  if (/id="productTitle"/.test(html)) {
    const a = parseAmazon(html);
    if (a.price) return a;
    res.title = a.title;
  }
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

const JUNK_HEADINGS = /add to your order|added to cart|customers (also|who)|sponsored|product (description|information|details)|about this item|frequently bought|top reviews|similar|related|compare|sign in|your (cart|account)|deliver to|choose a|select (a|your)|offers|bank offer|^\s*search/i;

// Pick the real product name from page text: a long heading that isn't a pop-up or a section title.
export function titleFromText(raw, hintWords = []) {
  const heads = [...String(raw || "").matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => m[1].replace(/[*_`]/g, "").trim())
    .filter((h) => h.length > 15 && !JUNK_HEADINGS.test(h));
  if (hintWords.length) {
    const scored = heads.map((h) => ({ h, n: hintWords.filter((w) => h.toLowerCase().includes(w)).length })).sort((a, b) => b.n - a.n);
    if (scored[0] && scored[0].n >= 1) return scored[0].h;
  }
  return heads[0] || "";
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
  // Amazon shows the deal price right after the discount: "-52% ₹59,480"
  const deal = t.slice(start, start + 12000).match(/-\s?\d{1,2}\s?%[\s\S]{0,40}?(?:₹|rs\.?)\s*([\d,]{3,9})/i);
  if (deal) {
    const n = Number(deal[1].replace(/,/g, ""));
    if (n >= 500 && n <= 1500000) return n;
  }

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

async function tavily(path, body, key, ms = 15000) {
  try {
    const res = await tavilyFetch(`https://api.tavily.com/${path}`, {
      signal: AbortSignal.timeout(ms), method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) { console.log(`tavily ${path} ${res.status}`); return null; }
    return await res.json();
  } catch (e) { console.log(`tavily ${path} error ${String(e.message).slice(0, 80)}`); return null; }
}

// amzn.in / amzn.to short links: follow the redirect to find the real product URL
async function resolveShort(url) {
  try {
    const h = new URL(url).hostname;
    if (!/amzn\.(in|to|eu)|dl\.flipkart\.com|fkrt\.it/.test(h)) return url;
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(6000), headers: { "User-Agent": UA } });
    const loc = res.headers.get("location");
    return loc ? new URL(loc, url).toString() : url;
  } catch { return url; }
}

export async function fetchPagePrice(rawUrl, hintWords = []) {
  const c = canonicalUrl(await resolveShort(rawUrl));
  const url = c.url;
  let titleHint = "";
  const key0 = (keysFor("TAVILY_API_KEY")[0]);
  if (c.asin && !hintWords.length && key0) {
    const d = await tavily("search", { query: c.asin, include_domains: ["amazon.in"], max_results: 5 }, key0, 12000);
    const hit = (d?.results || []).find((r) => String(r.url).toUpperCase().includes(c.asin));
    if (hit?.title) {
      titleHint = String(hit.title).replace(/^amazon\.in\s*[:|-]\s*/i, "").replace(/\s*[:|]\s*amazon\.in.*$/i, "").replace(/\s*:\s*[^:]*$/, "").trim();
      hintWords = titleHint.toLowerCase().split(/\W+/).filter((w) => w.length > 2).slice(0, 8);
      console.log("asin title:", titleHint.slice(0, 80));
    }
  }
  // 1) direct
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9", Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
    });
    console.log(`direct fetch ${res.status} ${url}`);
    if (res.ok) {
      const html = (await res.text()).slice(0, 3_000_000);
      if (isBlocked(html)) console.log("direct fetch: blocked page");
      else {
        const r = parseHtml(html);
        if (r.price) return { ...r, method: "page-data" };
        if (r.title) titleHint = r.title;
      }
    }
  } catch (e) { console.log("direct fetch error", String(e.message).slice(0, 80)); }
  // 2) Tavily fetches the page for us
  const key = (keysFor("TAVILY_API_KEY")[0]);
  if (!key) return titleHint ? { title: titleHint, price: 0, method: "none" } : null;
  for (const depth of ["basic", "advanced"]) {
    const d = await tavily("extract", { urls: [url], extract_depth: depth }, key, depth === "basic" ? 12000 : 18000);
    const raw = d?.results?.[0]?.raw_content || "";
    console.log(`tavily extract ${depth}: ${raw.length} chars`);
    if (!raw || isBlocked(raw)) continue;
    const firstHeading = titleFromText(raw, hintWords);
    const title = titleHint || firstHeading;
    const price = priceFromText(raw, title);
    if (price) return { title, price, method: `page-text-${depth}` };
    titleHint = titleHint || firstHeading;
  }
  // 3) Amazon: find this exact product (by its ASIN code) in search results and read the price there
  if (c.asin) {
    const d = await tavily("search", { query: `${c.asin} price`, include_domains: ["amazon.in"], max_results: 5, search_depth: "advanced", include_raw_content: true }, key, 20000);
    const hit = (d?.results || []).find((r) => String(r.url).toUpperCase().includes(c.asin));
    console.log(`asin search: ${d?.results?.length || 0} results, match=${!!hit}, raw=${hit?.raw_content?.length || 0}`);
    if (hit) {
      const rawT = String(hit.raw_content || "");
      const t2 = titleFromText(rawT, hintWords) || String(hit.title || "").replace(/\s*[:|].*amazon\.in.*$/i, "").trim();
      const price = (rawT && !isBlocked(rawT) ? priceFromText(rawT, t2) : 0) || priceFromText(`${hit.title}\n${hit.content}`, "");
      if (price) return { title: titleHint || String(hit.title || "").replace(/\s*[:|].*amazon\.in.*$/i, "").trim(), price, method: "asin-search" };
    }
  }
  return titleHint ? { title: titleHint, price: 0, method: "none" } : null;
}
