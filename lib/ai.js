import { tavilyFetch, keysFor, liveKeys, markDead } from "./keys.js";
import { searchPrices } from "./prices";
import { searchMarket } from "./market";
// Live report generation: Gemini with Google Search grounding (real, current web results),
// with Groq as a no-search fallback. The model only gathers facts; all money maths happens
// in lib/calc.js.

const SCHEMA = `{
  "isProduct": true,                // false if this is not a real, identifiable electronics product model (e.g. random text)
  "name": "exact product model name",
  "brand": "brand",
  "category": "laptop | phone | tablet | tv | fridge | washing_machine | ac | other",
  "price": 0,                       // current selling price in INR: the page price if given, else the VERIFIED PRICE below
  "priceHistory": { "low": 0, "avg": 0, "high": 0, "note": "is the current 'discount' real? one sentence" },
  "launch": { "date": "Month YYYY", "launchPrice": 0 },
  "timing": {
    "status": "wait | neutral | good",   // 'wait' only if a successor/new chip is expected within ~4 months or already out
    "headline": "one short sentence",
    "successor": "name of next model / newer chip, or 'None announced'",
    "expected": "when, with how sure we are",
    "confidence": "high | medium | low",
    "typicalDropPct": 0,              // how much this model's price usually falls after its successor launches
    "detail": "2-3 plain sentences, facts only, no buy/don't-buy advice"
  },
  "resale": { "pct": [100, 0, 0, 0, 0, 0], "confidence": "high | medium | low", "basis": "what listings this is based on" },
                                    // % of purchase price you get when selling after 0..5 years (India second-hand market: OLX, Cashify)
  "repairs": [ { "part": "Display", "official": [0, 0], "local": [0, 0], "chance3y": 0.1, "warrantyNote": "short" } ],
                                    // 3-5 most common/expensive failures, INR ranges at official service centre vs local shop,
                                    // chance3y = probability it's needed in the first 3 years (0-1)
  "energy": { "stars": 0, "kwhYear": 0, "lifespanYears": 0, "kwhSource": "label value or estimate" },  // ONLY for tv/fridge/washing_machine/ac, else null
  "complaints": [ { "issue": "short", "detail": "one sentence, what real owners report repeatedly" } ],   // 2-4 items from Reddit/forums/reviews
  "fit": { "college": {"ok": true, "note": ""}, "coding": {"ok": true, "note": ""}, "gaming": {"ok": true, "note": ""}, "editing": {"ok": true, "note": ""}, "family": {"ok": true, "note": ""} },
                                    // include only the uses that make sense for this category
  "alternatives": [ { "name": "", "price": 0, "note": "why it's worth comparing, short" } ],   // 2-3 in the same budget
  "newerModel": { "name": "", "price": 0, "note": "" }   // ONLY if a newer generation of this exact product line is ALREADY on sale in India (e.g. M5 for an M3 MacBook); else null
}`;

function buildPrompt({ query, price, url }) {
  const today = new Date().toISOString().slice(0, 10);
  return `You are the research engine of a shopping tool for Indian buyers of electronics. Today is ${today}.
Product the user is looking at: "${query}"${price ? `\nVERIFIED current price from the store page: ₹${price} (use exactly this as "price")` : ""}${url ? `\nPage: ${url}` : ""}

Search the web for CURRENT information about this exact model in India: launch date and launch price, price history,
whether a successor or newer processor/chip is out or expected soon, second-hand resale prices by age, repair and spare-part
costs (official service vs local shops), BEE star label energy use if it is an appliance, and repeated owner complaints.

Rules:
- All money in Indian Rupees as plain numbers (no symbols, no commas).
- NEVER invent or guess a number. Every price, date and cost must come from the search results provided (or the page price).
  If the results don't contain a number you need, use null for single values and set that section's confidence to "low".
- The current price must be today's selling price in India for THIS exact model and variant, not the launch price, MRP or a different variant.
- Give ranges and honest confidence.
- If the input is not a real, specific electronics product you can identify from the results, return {"isProduct": false} and nothing else.
- Never tell the user to buy or not buy. Facts only.
- Plain English, no marketing words.

Reply with ONLY one JSON object (no markdown fences, no comments) matching this shape:
${SCHEMA}`;
}

function extractJson(text) {
  if (!text) throw new Error("Empty AI response");
  let t = text.replace(/```json|```/g, "").trim();
  const start = t.indexOf("{"), end = t.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON in AI response");
  t = t.slice(start, end + 1).replace(/\/\/[^\n"]*$/gm, "");
  return JSON.parse(t);
}


// Ask Google which models this key can actually use (names change often), once per server instance.
let _modelCache = null;
async function availableFlashModels(key) {
  if (_modelCache && Date.now() - _modelCache.t < 3600 * 1000) return _modelCache.list;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${key}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const d = await res.json();
    const list = (d.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .filter((n) => /flash/.test(n) && !/image|tts|audio|live|thinking|exp|preview/.test(n))
      .sort((a, b) => {
        const lite = (n) => (/lite/.test(n) ? 0 : 1);           // lite first: fastest, most free quota
        const ver = (n) => parseFloat((n.match(/(\d+(\.\d+)?)/) || [0, 0])[1]);
        return lite(a) - lite(b) || ver(b) - ver(a);
      });
    _modelCache = { t: Date.now(), list };
    return list;
  } catch { return []; }
}

async function callGemini(prompt, { allowSearch = true, deadline = Date.now() + 50000 } = {}) {
  const keys = liveKeys("GEMINI_API_KEY");
  if (!keys.length) throw new Error("NO_KEY");
  let lastErr, fallback;
  for (const key of keys) {
    try {
      const r = await callGeminiWith(key, prompt, { allowSearch, deadline });
      if (!r.warning) return r;
      fallback = fallback || r; // worked, but without Google Search: see if another key still has search quota
      continue;
    }
    catch (e) {
      lastErr = e;
      if (e.message === "TIMEOUT") throw e;
      if (/ 429| 403| 400/.test(e.message)) { markDead(key); console.warn(`Gemini key …${key.slice(-4)} out of quota, trying next`); continue; }
      throw e;
    }
  }
  if (fallback) return fallback;
  throw lastErr || new Error("Gemini failed");
}

async function callGeminiWith(key, prompt, { allowSearch, deadline }) {
  const discovered = await availableFlashModels(key);
  const models = [...new Set([process.env.GEMINI_MODEL, ...discovered.slice(0, 3), "gemini-flash-lite-latest", "gemini-flash-latest"].filter(Boolean))].slice(0, 5);
  let lastErr;
  // First try every model WITH Google Search (live web facts), then without it.
  for (const useSearch of allowSearch ? [true, false] : [false]) {
    for (const model of models) {
      try {
        const body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } };
        if (useSearch) body.tools = [{ google_search: {} }];
        const left = deadline - Date.now();
        if (left < 4000) throw new Error("DEADLINE");
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
          signal: AbortSignal.timeout(Math.min(25000, left)),
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          lastErr = new Error(`Gemini ${model}${useSearch ? "+search" : ""} ${res.status}: ${(await res.text()).slice(0, 160)}`);
          console.warn(lastErr.message);
          continue;
        }
        const data = await res.json();
        const cand = data.candidates?.[0];
        const text = (cand?.content?.parts || []).map((p) => p.text || "").join("");
        const json = extractJson(text);
        const chunks = cand?.groundingMetadata?.groundingChunks || [];
        const sources = chunks.filter((c) => c.web?.uri).map((c) => ({ title: c.web.title || "Web source", url: c.web.uri }));
        return {
          json, sources,
          engine: `Gemini (${model})${useSearch ? " + Google Search" : ""}`,
          warning: useSearch || !allowSearch ? undefined : "Live web search wasn't available for this request, so this report uses the AI's built-in knowledge. Treat numbers as rough estimates.",
        };
      } catch (e) {
        if (e.message === "DEADLINE") throw new Error("TIMEOUT");
        lastErr = e; console.warn(`Gemini ${model}: ${String(e.name === "TimeoutError" ? "timed out" : e.message).slice(0, 200)}`);
      }
    }
  }
  throw lastErr || new Error("Gemini failed");
}


// Free web search (Tavily: 1,000 searches/month free). We run a few focused searches and give
// the snippets to the AI, so the report is based on real, current web pages.
async function tavilyResearch(query, price) {
  const key = (keysFor("TAVILY_API_KEY")[0]);
  if (!key) return null;
  const pricePromise = searchPrices(query, key);
  const marketPromise = searchMarket(query, key);
  // Keep this small: every search costs a credit. Resale comes from searchMarket, price from searchPrices.
  const queries = [
    `${query} launch date launch price India successor new model`,
    `${query} repair cost India service centre common problems owner complaints`,
  ];
  const results = await Promise.all(queries.map(async (q) => {
    try {
      const res = await tavilyFetch("https://api.tavily.com/search", {
        signal: AbortSignal.timeout(9000),
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ query: q, search_depth: "basic", max_results: 6, include_answer: false, country: "india" }),
      });
      if (!res.ok) { console.warn("Tavily", res.status, (await res.text()).slice(0, 120)); return { q, items: [] }; }
      const d = await res.json();
      return { q, items: (d.results || []).map((r) => ({ title: r.title, url: r.url, content: String(r.content || "").slice(0, 700) })) };
    } catch (e) { console.warn("Tavily error", String(e.message).slice(0, 120)); return { q, items: [] }; }
  }));
  const prices = await pricePromise;
  const market = await marketPromise;
  const all = [...results.flatMap((r) => r.items), ...prices.pages.map((p) => ({ title: p.title, url: p.url, content: p.content }))];
  if (!all.length) return null;
  const seen = new Set();
  const sources = all.filter((r) => r.url && !seen.has(r.url) && seen.add(r.url)).map((r) => ({ title: r.title || r.url, url: r.url }));
  const context = results.map((r) => `### Search: ${r.q}\n` + r.items.map((it, i) => `[${i + 1}] ${it.title} (${it.url})\n${it.content}`).join("\n\n")).join("\n\n");
  let priceBlock = "";
  if (prices.pages.length) {
    priceBlock = "### Current price listings (trusted Indian price sites)\n" +
      prices.pages.map((p) => `- ${p.title} (${p.url}) — prices seen: ${p.amounts.length ? p.amounts.map((a) => "₹" + a).join(", ") : "none"}`).join("\n");
    if (prices.consensus) priceBlock += `\nVERIFIED PRICE (median of ${prices.consensus.agreeing} agreeing listings): ₹${prices.consensus.value}`;
  }
  let marketBlock = "";
  if (market && (market.used || market.buyback || market.refurb)) {
    marketBlock = "### Second-hand market today (verified listings)\n" +
      (market.used ? `- Used, owners asking on OLX/Quikr: about ₹${market.used.value} (${market.used.n} listings)\n` : "") +
      (market.buyback ? `- Cashify buyback quote: up to ₹${market.buyback.value}\n` : "") +
      (market.refurb ? `- Refurbished price: from ₹${market.refurb.value} (${new URL(market.refurb.best.url).hostname})\n` : "") +
      "Use these to set the resale curve: they show what this model is worth at its CURRENT age.";
    for (const x of [...(market.used?.sources || []), ...(market.refurb?.sources || []), ...(market.buyback?.sources || [])]) {
      if (!sources.some((s2) => s2.url === x.url)) sources.push({ title: x.title || x.url, url: x.url });
    }
  }
  return { context: [priceBlock, marketBlock].filter(Boolean).join("\n\n") + "\n\n" + context, sources, prices, market };
}

async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("NO_GROQ_KEY");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    signal: AbortSignal.timeout(20000),
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt + "\n\n(You cannot browse; use your knowledge and mark confidence low where unsure.)" }],
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}`);
  const data = await res.json();
  return { json: extractJson(data.choices?.[0]?.message?.content), sources: [], engine: "Groq Llama (no live search)" };
}

export async function generateReport(input) {
  const start = Date.now();
  const basePrompt = buildPrompt(input);
  const web = await tavilyResearch(input.query, input.price);
  if (web) {
    const prompt = basePrompt + `\n\nHere are FRESH WEB SEARCH RESULTS from today. Base your answer on these first (they are more current than your training data); use your own knowledge only to fill gaps, and lower confidence where the results say nothing.\n\n${web.context.slice(0, 24000)}`;
    try {
      const r = await callGemini(prompt, { allowSearch: false, deadline: start + (process.env.GROQ_API_KEY ? 55000 : 75000) });
      return { ...r, sources: web.sources, prices: web.prices, market: web.market, engine: `${r.engine.replace(/ \+ Google Search/, "")} + Tavily web search` };
    } catch (e) {
      if (process.env.GROQ_API_KEY) {
        const r = await callGroq(prompt);
        return { ...r, sources: web.sources, prices: web.prices, market: web.market, engine: "Groq Llama + Tavily web search", warning: undefined };
      }
      throw e;
    }
  }
  try {
    return await callGemini(basePrompt, { deadline: start + (process.env.GROQ_API_KEY ? 55000 : 75000) });
  } catch (e) {
    if (process.env.GROQ_API_KEY) {
      const r = await callGroq(basePrompt);
      r.warning = "Live web search was unavailable, so this report uses the AI's built-in knowledge. Treat numbers as rough.";
      return r;
    }
    throw e;
  }
}
