// Several free API keys can be added, so the app keeps working when one runs out of free quota.
// Add them in Vercel as TAVILY_API_KEY, TAVILY_API_KEY_2, TAVILY_API_KEY_3 ... (or comma-separated in one).
// Same for GEMINI_API_KEY, GEMINI_API_KEY_2 ...

const dead = new Map(); // key -> time it ran out (skip it for an hour)
const DEAD_MS = 60 * 60 * 1000;

export function keysFor(name) {
  const list = [];
  for (const [k, v] of Object.entries(process.env)) {
    if (k === name || new RegExp(`^${name}_\\d+$`).test(k)) {
      for (const part of String(v || "").split(/[\s,]+/)) if (part) list.push({ k, part });
    }
  }
  list.sort((a, b) => a.k.localeCompare(b.k, undefined, { numeric: true }));
  return [...new Set(list.map((x) => x.part))];
}

export function liveKeys(name) {
  const now = Date.now();
  const all = keysFor(name);
  const ok = all.filter((k) => !(dead.has(k) && now - dead.get(k) < DEAD_MS));
  return ok.length ? ok : all; // if every key looks used up, still try them (quota may have reset)
}

export function markDead(key) { dead.set(key, Date.now()); }

export function hasKey(name) { return keysFor(name).length > 0; }

// Drop-in replacement for fetch() on api.tavily.com: picks a working key, moves to the next one
// when a key is out of credits (432), rate limited (429) or invalid (401).
export async function tavilyFetch(url, init = {}) {
  const keys = liveKeys("TAVILY_API_KEY");
  if (!keys.length) return new Response(JSON.stringify({ error: "no key" }), { status: 401 });
  let last;
  for (const key of keys) {
    const headers = { ...(init.headers || {}), Authorization: `Bearer ${key}` };
    try {
      const res = await fetch(url, { ...init, headers });
      if ([401, 429, 432, 433].includes(res.status)) {
        markDead(key);
        console.warn(`Tavily key …${key.slice(-4)} unavailable (${res.status}), trying next`);
        last = res;
        continue;
      }
      return res;
    } catch (e) {
      last = e;
      if (e.name === "TimeoutError" || e.name === "AbortError") throw e; // don't retry slow calls on every key
    }
  }
  if (last instanceof Response) return last;
  throw last || new Error("Tavily failed");
}
