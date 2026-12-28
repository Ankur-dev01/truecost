// All money maths lives here. No AI involved: the AI (or our curated data) gives the
// inputs, this file turns them into the numbers the user sees.

export const KIND = {
  laptop: "gadget", phone: "gadget", tablet: "gadget", tv: "appliance",
  fridge: "appliance", washing_machine: "appliance", ac: "appliance", other: "gadget",
};

// Fallback curves when a product has too little resale data (value left, % of price paid)
export const DEFAULT_RESALE = {
  laptop: [100, 58, 45, 35, 27, 20],
  phone: [100, 55, 42, 32, 24, 18],
  tablet: [100, 60, 47, 37, 29, 22],
  tv: [100, 50, 38, 28, 20, 14],
  fridge: [100, 55, 45, 37, 30, 24],
  washing_machine: [100, 55, 44, 35, 28, 22],
  ac: [100, 58, 47, 38, 31, 25],
  other: [100, 55, 42, 32, 24, 18],
};

export const DEFAULT_LIFESPAN = { tv: 7, fridge: 10, washing_machine: 9, ac: 9 };

// Typical yearly electricity use when the label value is unknown
export const DEFAULT_KWH = { tv: 120, fridge: 220, washing_machine: 90, ac: 1100 };

// Typical Indian repair costs by category, used only when web results had no model-specific numbers.
export const DEFAULT_REPAIRS = {
  laptop: [["Display", [8000, 15000], [5000, 9000], 0.1], ["Battery", [5000, 8000], [3500, 6000], 0.2], ["Motherboard", [15000, 30000], [8000, 15000], 0.08], ["Keyboard", [3000, 6000], [1500, 3500], 0.1]],
  phone: [["Screen", [8000, 18000], [4000, 10000], 0.15], ["Battery", [3000, 6000], [1500, 3500], 0.15], ["Back panel", [3000, 8000], [1500, 4000], 0.1], ["Motherboard", [12000, 30000], [7000, 15000], 0.04]],
  tablet: [["Screen", [9000, 20000], [6000, 12000], 0.12], ["Battery", [4000, 7000], [2500, 4500], 0.12], ["Charging port", [2000, 4000], [1000, 2500], 0.08]],
  tv: [["Panel (screen)", [15000, 35000], [10000, 25000], 0.05], ["Mainboard", [4000, 9000], [2500, 6000], 0.1], ["Backlight strips", [3000, 6000], [2000, 4000], 0.12], ["Power board", [2500, 5000], [1500, 3500], 0.08]],
  fridge: [["Compressor", [8000, 12000], [6000, 9000], 0.04], ["PCB", [4000, 6500], [2500, 4000], 0.1], ["Gas refill", [2500, 3500], [1800, 2500], 0.08]],
  washing_machine: [["Motor", [5000, 9000], [3500, 6000], 0.05], ["PCB", [4000, 7000], [2500, 4500], 0.12], ["Drain pump", [1500, 3000], [800, 1800], 0.12], ["Drum bearing", [3000, 5000], [2000, 3500], 0.06]],
  ac: [["Compressor", [12000, 20000], [9000, 15000], 0.04], ["PCB", [4000, 8000], [2500, 5000], 0.1], ["Gas refill", [3000, 4500], [2000, 3500], 0.15], ["Fan motor", [3000, 5000], [2000, 3500], 0.06]],
};

export const mid = (r) => (Array.isArray(r) ? (Number(r[0]) + Number(r[1])) / 2 : Number(r) || 0);

export const inr = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return "₹" + Math.round(n).toLocaleString("en-IN");
};

export function kindOf(report) {
  return report.kind || KIND[report.category] || "gadget";
}

// Expected repair spend over the period: sum of (chance it happens × typical local cost)
export function expectedRepairs(report, years) {
  const scale = Math.min(years / 3, 2); // chances are quoted for 3 years
  return (report.repairs || []).reduce((sum, r) => {
    const chance = Math.min(1, (Number(r.chance3y) || 0) * scale);
    const cost = r.local ? mid(r.local) : mid(r.official);
    return sum + chance * cost;
  }, 0);
}

export function resaleValue(report, years) {
  const curve = report.resale?.pct?.length >= 6 ? report.resale.pct : DEFAULT_RESALE[report.category] || DEFAULT_RESALE.other;
  const y = Math.max(0, Math.min(5, years));
  const lo = Math.floor(y), hi = Math.ceil(y);
  const pct = lo === hi ? curve[lo] : curve[lo] + (curve[hi] - curve[lo]) * (y - lo);
  return (report.price * pct) / 100;
}

// The headline number.
export function realCost(report, { years, tariff = 8 } = {}) {
  const kind = kindOf(report);
  const price = Number(report.price) || 0;
  if (kind === "appliance") {
    const life = years || report.energy?.lifespanYears || DEFAULT_LIFESPAN[report.category] || 8;
    const kwh = report.energy?.kwhYear || DEFAULT_KWH[report.category] || 150;
    const electricity = kwh * tariff * life;
    const repairs = expectedRepairs(report, life);
    const resale = resaleValue(report, Math.min(life, 5)) * (life > 5 ? 0.5 : 1); // scrap/resale at end of life
    const total = price + electricity + repairs - resale;
    return { kind, years: life, price, electricity, repairs, resale, total, perYear: total / life, kwh, tariff };
  }
  const yrs = years || 3;
  const resale = resaleValue(report, yrs);
  const repairs = expectedRepairs(report, yrs);
  const total = price - resale + repairs;
  return { kind, years: yrs, price, resale, repairs, electricity: 0, total, perYear: total / yrs };
}

export function confidenceLabel(c) {
  const v = String(c || "medium").toLowerCase();
  if (v.startsWith("h")) return "High";
  if (v.startsWith("l")) return "Low";
  return "Medium";
}

// Fill gaps so the UI never breaks, whatever the AI returned.
export function normalize(r) {
  const out = { ...r };
  out.category = KIND[out.category] ? out.category : "other";
  out.kind = KIND[out.category];
  out.price = Number(out.price) || 0;
  const badCurve = (p) => !Array.isArray(p) || p.length < 6 || p.slice(1).some((n) => !(Number(n) > 0)) || Number(p[1]) > 100;
  if (!out.resale || badCurve(out.resale.pct)) {
    out.resale = { pct: DEFAULT_RESALE[out.category], confidence: "low", basis: "Category average (not enough model-specific listings)" };
  } else {
    out.resale.pct = out.resale.pct.slice(0, 6).map((n, i) => (i === 0 ? 100 : Math.max(0, Math.min(100, Number(n) || 0))));
  }
  out.repairs = (out.repairs || []).filter((x) => x && x.part).map((x) => ({
    ...x,
    official: Array.isArray(x.official) ? x.official.map(Number) : null,
    local: Array.isArray(x.local) ? x.local.map(Number) : null,
    chance3y: Math.max(0, Math.min(1, Number(x.chance3y) || 0.1)),
  })).map((x) => ({
    ...x,
    official: x.official && x.official.every((n) => n > 0) ? x.official : null,
    local: x.local && x.local.every((n) => n > 0) ? x.local : null,
  })).filter((x) => x.official || x.local);
  if (!out.repairs.length && DEFAULT_REPAIRS[out.category]) {
    out.repairs = DEFAULT_REPAIRS[out.category].map(([part, official, local, chance3y]) => ({ part, official, local, chance3y, warrantyNote: "Typical cost for this category (no model-specific prices found)" }));
  }
  if (out.kind === "appliance") {
    out.energy = {
      stars: out.energy?.stars ?? null,
      kwhYear: Number(out.energy?.kwhYear) || DEFAULT_KWH[out.category] || 150,
      lifespanYears: Number(out.energy?.lifespanYears) || DEFAULT_LIFESPAN[out.category] || 8,
      kwhSource: out.energy?.kwhSource || "Estimated from star rating",
    };
  }
  out.timing = out.timing || { status: "neutral", headline: "No upcoming successor found", confidence: "low" };
  out.complaints = out.complaints || [];
  out.fit = out.fit || [];
  out.alternatives = out.alternatives || [];
  out.sources = (out.sources || []).filter((s) => s && s.url);
  return out;
}
