// Upcoming events that usually knock down resale value of products people already own.
// Used by the Vault's "Best time to sell" alert.
export const SELL_SIGNALS = [
  { match: ["galaxy", "s2"], event: "Galaxy S27 launch", date: "2027-02-01", drop: 0.15, confidence: "Medium",
    basis: "Samsung launches the S series every Jan–Feb; reports point to early 2027." },
  { match: ["iphone"], event: "iPhone 18 launch", date: "2027-03-01", drop: 0.10, confidence: "Low",
    basis: "Standard iPhone 18 was skipped in Sept 2026 and is rumoured for early 2027." },
  { match: ["macbook", "air"], event: "Next MacBook Air refresh", date: "2027-03-01", drop: 0.08, confidence: "Medium",
    basis: "Apple refreshed the Air in Mar 2025 and Mar 2026; the pattern points to Mar 2027." },
];

export function sellSignalFor(name) {
  const t = String(name || "").toLowerCase();
  return SELL_SIGNALS.find((s) => s.match.every((w) => t.includes(w))) || null;
}
