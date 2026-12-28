// Turn a pasted Amazon/Flipkart/other link into a readable product name.
// (We never scrape store pages from the server: the extension reads the page in the
// user's own browser, and the web app uses the product name inside the link.)
export function queryFromInput(input) {
  const raw = String(input || "").trim();
  if (!/^https?:\/\//i.test(raw)) return { query: raw, url: null, store: null };
  let u;
  try { u = new URL(raw); } catch { return { query: raw, url: null, store: null }; }
  const host = u.hostname.replace(/^www\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  let slug = "";
  if (host.includes("amazon.")) {
    const i = parts.findIndex((p) => p === "dp" || p === "gp");
    slug = i > 0 ? parts[i - 1] : parts[0] || "";
  } else if (host.includes("flipkart.")) {
    const i = parts.findIndex((p) => p === "p");
    slug = i > 0 ? parts[i - 1] : parts[0] || "";
  } else {
    slug = parts.sort((a, b) => b.length - a.length)[0] || "";
  }
  const query = decodeURIComponent(slug).replace(/[-_+]+/g, " ").replace(/\s+/g, " ").trim();
  const store = host.includes("amazon.") ? "Amazon" : host.includes("flipkart.") ? "Flipkart" : host;
  return { query, url: raw, store };
}
