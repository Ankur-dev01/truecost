import { keysFor } from "../../../lib/keys";
import { NextResponse } from "next/server";
import { findHero, heroById } from "../../../lib/heroes";
import { generateReport } from "../../../lib/ai";
import { normalize } from "../../../lib/calc";
import { queryFromInput } from "../../../lib/query";
import { fetchPagePrice } from "../../../lib/pagePrice";
import { anchorCurve } from "../../../lib/market";
import { isStore, storeName } from "../../../lib/links";
import { verifiedOffers } from "../../../lib/offers";

function yearsSince(dateStr) {
  const t = Date.parse(String(dateStr || "").replace(/^(early|mid|late)\s+/i, ""));
  if (Number.isNaN(t)) { const y = (String(dateStr).match(/(20\d{2})/) || [])[1]; return y ? (Date.now() - Date.parse(`${y}-06-30`)) / 31557600000 : null; }
  return (Date.now() - t) / 31557600000;
}

const NOT_PRODUCT = "We couldn't recognise that as an electronics product. Type the full model name (e.g. \"Samsung Galaxy S25 256GB\") or paste a product link from a store.";

// Cheap check before spending any searches: needs a brand/model-like name, not a random word.
function looksLikeProduct(q) {
  const t = String(q || "").trim();
  if (t.length < 4) return false;
  const words = t.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  const hasDigit = /\d/.test(t);
  return words.length >= 2 || (words.length >= 1 && hasDigit && t.length >= 5);
}

export const maxDuration = 90;
export const dynamic = "force-dynamic";

const cache = globalThis.__tcCache || (globalThis.__tcCache = new Map());
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };

export function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

async function handle({ q, title, price, url, id }) {
  price = Number(price) || 0;
  if (id) {
    const h = heroById(id);
    if (h) return { ...normalize(h), mode: "curated" };
  }
  const fromLink = queryFromInput(url || q);
  let query = (title || fromLink.query || "").slice(0, 300);
  if (!query && !fromLink.url) return { error: "Paste a product link or type a product name." };

  // A pasted store link: read the exact price and name from that page, so we show the same price the store shows.
  let linkPage = null;
  const productUrl = fromLink.url || url;
  if (productUrl && !(price && Number(price) > 0)) {
    const hint = String(fromLink.query || "").toLowerCase().split(/\s+/).filter((w) => w.length > 2 && !/^(dp|gp|ref|product|www|https?)$/.test(w));
    linkPage = await fetchPagePrice(productUrl, hint);
    console.log("link page:", productUrl.slice(0, 80), JSON.stringify(linkPage));
    // Use the page's title only if it is clearly the same product as the link (not a "robot check" page)
    const slugWords = new Set(hint);
    const titleOk = linkPage?.title && linkPage.title.length > 15 && !/add to your order|added to cart|sign in|robot|captcha/i.test(linkPage.title) &&
      (!slugWords.size || linkPage.title.toLowerCase().split(/\W+/).filter((w) => slugWords.has(w)).length >= 2);
    if (titleOk) query = linkPage.title.slice(0, 300);
    else if (linkPage) {
      linkPage.title = "";
      // an ASIN match is the exact product even if its title is short; otherwise don't trust a price from an unrelated page
      if (slugWords.size && linkPage.method !== "asin-search") linkPage.price = 0;
    }
    if (linkPage?.price) price = linkPage.price;
  }
  if (!title && !fromLink.url && !looksLikeProduct(query)) return { error: NOT_PRODUCT, code: "NOT_PRODUCT" };
  const linkSource = linkPage?.price ? { type: "link", label: `Price on the ${fromLink.store || "store"} page you pasted (read just now)`, url: productUrl, site: (() => { try { return new URL(productUrl).hostname.replace(/^www\./, ""); } catch { return ""; } })() } : null;

  const hero = findHero(`${title || ""} ${fromLink.query || ""} ${q || ""}`);
  if (hero) {
    const r = { ...normalize(hero), mode: "curated", priceSource: { type: "curated", label: "Checked by our team on 29 Nov 2026" } };
    if (price > 0) {
      r.price = price;
      r.priceSource = linkSource || { type: "page", label: "Price on the page you're viewing" };
      if (productUrl) r.offers = [{ store: storeName(productUrl), url: productUrl, price, here: true, verified: true }];
    }
    return r;
  }

  const key = (query + "|" + (price || "")).toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 7 * 24 * 3600 * 1000) return hit.r;

  try {
    const { json, sources, engine, warning, prices, market } = await generateReport({ query, price, url: fromLink.url || url });
    const aiPrice = Number(json.price) || 0;
    const c = prices?.consensus;
    // Price priority: 1) the price on the store page the user is looking at, 2) price found on
    // trusted price sites, 3) the AI's number (shown as an estimate).
    let finalPrice = aiPrice, priceSource;
    // Sanity check a price read from a pasted page: reject it if it's wildly off what stores charge
    // (that usually means we read an EMI, an accessory or a protection plan by mistake).
    const MIN = { laptop: 8000, phone: 3000, tablet: 4000, tv: 6000, fridge: 7000, washing_machine: 7000, ac: 15000 };
    if (linkSource && price) {
      const tooLow = price < (MIN[json.category] || 0) || (c && c.agreeing >= 2 && price < c.value * 0.4);
      const tooHigh = c && c.agreeing >= 2 && price > c.value * 2.5;
      if (tooLow || tooHigh) {
        console.log(`rejected page price ${price} (category ${json.category}, stores ${c?.value})`);
        price = 0;
      }
    }
    const PLAN = /warranty plan|protection plan|extended warranty|care pack|gift card|subscription|insurance|recharge|e-mail delivery/i;
    if (PLAN.test(json.name || "") || PLAN.test(query)) return { error: "That looks like a warranty plan or service, not a device. Open the product itself to see its real cost.", code: "NOT_PRODUCT" };
    if (json.isProduct === false || (json.category === "other" && !price && !c)) {
      return { error: NOT_PRODUCT, code: "NOT_PRODUCT" };
    }
    if (price > 0) {
      finalPrice = price;
      priceSource = linkSource || { type: "page", label: "Price on the page you're viewing" };
    } else if (productUrl && c && c.agreeing >= 2) {
      finalPrice = c.value;
      priceSource = { type: "estimate", label: `We couldn't read the price on the page you pasted, so this is what ${c.agreeing} other stores charge. Open the product with the TrueCost extension for that store's exact price.`, url: c.source.url, site: new URL(c.source.url).hostname.replace(/^www\./, ""), low: c.low, high: c.high };
    } else if (productUrl) {
      finalPrice = c?.value || aiPrice;
      priceSource = { type: "estimate", label: "We couldn't read the price on the page you pasted, so this is an estimate. Open the product with the TrueCost extension for the exact price." };
    } else if (c && c.agreeing >= 2) {
      finalPrice = c.value;
      priceSource = { type: "web", label: `Price ${c.agreeing} store listings agree on today`, url: c.source.url, site: new URL(c.source.url).hostname.replace(/^www\./, ""), low: c.low, high: c.high, confidence: c.confidence };
    } else if (c) {
      finalPrice = c.value;
      priceSource = { type: "estimate", label: "Only one store listing found — price may differ. Paste the store link for the exact price.", url: c.source.url, site: new URL(c.source.url).hostname.replace(/^www\./, "") };
    } else {
      priceSource = { type: "estimate", label: "Estimated — no live price listing found. Check the store page." };
    }
    if (!finalPrice) return { error: "We couldn't find a current price for that product. Try pasting the Amazon/Flipkart link or using the extension on the product page." };
    const r = normalize({ ...json, price: finalPrice, sources: [...(sources || []), ...(json.sources || [])].slice(0, 12) });
    r.priceSource = priceSource;

    // 1) Resale anchored to today's real second-hand prices for this model
    if (market && market.sellNow && market.sellNow > r.price * 0.95) market.sellNow = null;
    if (market && market.refurb && market.refurb.value > r.price * 0.95) {
      market.refurb = null;
      if (!market.used && !market.buyback) market.sellNow = null; // it was only derived from the refurb price
    }
    if (market) {
      r.market = { used: market.used, buyback: market.buyback, refurb: market.refurb, sellNow: market.sellNow };
      const age = yearsSince(json.launch?.date);
      const anchored = anchorCurve(r.resale.pct, { sellNow: market.sellNow, age, price: r.price, launchPrice: json.launch?.launchPrice });
      if (anchored) {
        r.resale = {
          pct: anchored,
          confidence: (market.used?.n || 0) + (market.buyback?.n || 0) >= 3 ? "high" : "medium",
          basis: `Anchored to today's second-hand market for this model: a ${age.toFixed(1)}-year-old one sells for about ₹${market.sellNow.toLocaleString("en-IN")}` +
            `${market.used ? ` (OLX asking ≈ ₹${market.used.value.toLocaleString("en-IN")})` : ""}${market.buyback ? ` (Cashify buyback up to ₹${market.buyback.value.toLocaleString("en-IN")})` : ""}.`,
        };
      }
    }

    // 2) Where to buy it new: only exact product pages, re-read live, cheapest first
    r.offers = await verifiedOffers({
      query,
      altQuery: r.name,
      pages: prices?.pages || [],
      here: productUrl && price ? { url: productUrl, price } : null,
      refPrice: r.price,
      key: (keysFor("TAVILY_API_KEY")[0]),
    });

    // 3) A newer generation already on sale?
    if (json.newerModel?.name && !String(json.newerModel.name).toLowerCase().includes(String(r.name).toLowerCase().slice(0, 12))) {
      r.newerModel = { name: json.newerModel.name, price: Number(json.newerModel.price) || null, note: json.newerModel.note || "" };
    }
    if (aiPrice && finalPrice && Math.abs(aiPrice - finalPrice) / finalPrice > 0.2) r.priceNote = `The AI's own estimate (₹${aiPrice.toLocaleString("en-IN")}) didn't match live listings, so we used the verified price.`;
    r.id = "live-" + key.replace(/[^a-z0-9]+/g, "-").slice(0, 60);
    r.mode = "live";
    r.engine = engine;
    if (warning) r.warning = warning;
    r.generatedAt = new Date().toISOString();
    cache.set(key, { t: Date.now(), r });
    return r;
  } catch (e) {
    if (String(e.message).includes("NO_KEY")) {
      return { error: "Live analysis isn't switched on yet (no AI key configured). Try one of the demo products.", code: "NO_KEY" };
    }
    console.error(e);
    const busy = /TIMEOUT|503|429|timed out|aborted/i.test(String(e.message));
    return {
      error: busy
        ? "The AI service is busy right now. Please try again in a few seconds."
        : "We couldn't analyse that product right now. Try again, or try one of the demo products.",
      code: busy ? "BUSY" : "FAILED",
      detail: String(e.message).slice(0, 200),
    };
  }
}

export async function GET(req) {
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const r = await handle(p);
  return NextResponse.json(r, { status: r.error ? 422 : 200, headers: CORS });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const r = await handle(body);
  return NextResponse.json(r, { status: r.error ? 422 : 200, headers: CORS });
}
