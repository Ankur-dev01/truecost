// Curated reports for the demo products. Prices and dates were checked on 29 Nov 2026
// against the sources listed in each report. Resale and repair numbers are ranges built
// from public listings and repair-shop price lists, rounded and labelled by confidence.

export const HEROES = [
  {
    id: "macbook-air-m4",
    match: [["macbook", "air", "m4"]],
    name: "Apple MacBook Air 13\" (M4, 16GB, 256GB)",
    brand: "Apple",
    category: "laptop",
    price: 84990,
    priceHistory: { low: 83990, avg: 91990, high: 99900, note: "Launched at ₹99,900 in Mar 2025. ₹84,990 is close to its lowest-ever price." },
    launch: { date: "March 2025", launchPrice: 99900 },
    timing: {
      status: "neutral",
      headline: "Already one generation old — the M5 Air launched in March 2026",
      successor: "MacBook Air M5 (already on sale at ₹1,19,900)",
      expected: "Next refresh (M6) usually comes ~12 months after the last one: around Mar 2027",
      confidence: "medium",
      typicalDropPct: 12,
      detail: "Because the M5 model costs ₹35,000 more and the M4 already got its post-launch price cut, there is no big drop left to wait for. Apple's yearly Air refresh means the next one is likely around March 2027 (pattern, not confirmed).",
    },
    resale: {
      pct: [100, 74, 64, 55, 47, 40],
      confidence: "high",
      basis: "Used MacBook Air M1/M2 listings at the same age on OLX and Cashify. MacBooks hold value far better than Windows laptops.",
    },
    repairs: [
      { part: "Display", official: [18000, 28000], local: [12000, 18000], chance3y: 0.08, warrantyNote: "Not covered for physical damage; AppleCare+ covers it with a fee" },
      { part: "Battery", official: [10000, 14000], local: [5000, 9000], chance3y: 0.12, warrantyNote: "Lasts ~1,000 cycles, usually 3–4 years" },
      { part: "Logic board (motherboard)", official: [20000, 60000], local: [18000, 35000], chance3y: 0.05, warrantyNote: "Apple replaces the whole board, no chip-level repair" },
      { part: "Keyboard / top case", official: [18000, 35000], local: [8000, 15000], chance3y: 0.05, warrantyNote: "Top case includes keyboard, battery and trackpad" },
    ],
    complaints: [
      { issue: "256 GB fills up fast", detail: "Owners doing photos, video or coding say they hit the storage limit in the first year. Storage can't be upgraded later." },
      { issue: "Gets warm under long heavy loads", detail: "No fan, so it slows down during long video exports or games. Fine for study and office work." },
      { issue: "Only two USB-C ports", detail: "Most buyers end up needing a ₹2,000–4,000 USB hub." },
    ],
    fit: {
      college: { ok: true, note: "Excellent: light, 15+ hour battery." },
      coding: { ok: true, note: "Good. 16 GB is enough for most development; 256 GB storage is tight." },
      gaming: { ok: false, note: "Not a gaming laptop — most PC games don't run on macOS." },
      editing: { ok: true, note: "Fine for light editing; long exports slow down (no fan)." },
    },
    alternatives: [
      { name: "HP 15 (i5-13420H, 16GB, 512GB)", price: 59990, heroId: "hp-15-i5", note: "₹25,000 cheaper to buy" },
      { name: "MacBook Air M5 (16GB, 512GB)", price: 119900, note: "Newer, double storage, ₹35,000 more" },
    ],
    newerModel: { name: "Apple MacBook Air M5 (16GB, 512GB)", price: 119900, note: "Double the storage and a faster chip." },
    market: { refurb: { value: 75999, n: 1, best: { url: "https://www.cashify.in/buy-refurbished-laptops", title: "Cashify: Apple MacBook Air 2025 (M4 13.3 inch) refurbished" } } },
    sources: [
      { title: "TelecomTalk — MacBook Air M4 at ₹83,990 on Amazon (launch price ₹99,900)", url: "https://telecomtalk.info/?p=999715" },
      { title: "Digit — M5 MacBook Air launched in India at ₹1,19,900", url: "https://www.digit.in/news/laptops/apple-m5-macbook-air-launched-in-india-heres-whats-new-and-india-prices.html" },
      { title: "LaptopRepairWorld — MacBook repair cost, independent vs Apple Service", url: "https://www.laptoprepairworld.com/blog/macbook-repair-cost-vs-apple-service-india/" },
      { title: "LaptopRepairWorld — MacBook Air M4 battery and repair costs", url: "https://www.laptoprepairworld.com/blog/macbook-air-m4-vs-m3-battery-thermal-india/" },
      { title: "Cashify — refurbished MacBook Air M4 13.3-inch from ₹75,999", url: "https://www.cashify.in/buy-refurbished-laptops" },
    ],
  },
  {
    id: "hp-15-i5",
    match: [["hp", "15", "13420h"], ["hp", "15", "i5", "13th"], ["hp", "fr0028tu"]],
    name: "HP 15 (Intel Core i5-13420H, 16GB, 512GB)",
    brand: "HP",
    category: "laptop",
    price: 59990,
    mrp: 72000,
    priceHistory: { low: 52191, avg: 59499, high: 71990, note: "Has sold for as low as ₹52,191 (Nov 2025). The ‘MRP’ discount is mostly marketing — ₹59,990 is just the average price." },
    launch: { date: "2023 (13th Gen Intel platform)", launchPrice: null },
    timing: {
      status: "wait",
      headline: "The processor is two generations old",
      successor: "Laptops with Intel Core Ultra (Series 2/3) chips are already on sale at similar prices",
      expected: "Already available",
      confidence: "high",
      typicalDropPct: 13,
      detail: "13th Gen Intel H-series launched in 2023. Newer Core Ultra laptops in the same price band have better battery life and an NPU for AI features. Older-chip laptops lose resale value faster once newer chips are common.",
    },
    resale: {
      pct: [100, 52, 40, 30, 22, 16],
      confidence: "medium",
      basis: "Used HP/Lenovo/Dell i5 laptop listings on OLX and Cashify by age. Budget Windows laptops lose value quickly.",
    },
    repairs: [
      { part: "Display", official: [9000, 12000], local: [5000, 8000], chance3y: 0.10, warrantyNote: "Physical damage not covered" },
      { part: "Battery", official: [5000, 7000], local: [3500, 5500], chance3y: 0.25, warrantyNote: "41 Wh battery; owners report noticeable drop by year 2" },
      { part: "Motherboard", official: [18000, 25000], local: [8000, 14000], chance3y: 0.10, warrantyNote: "Covered in warranty year 1" },
      { part: "Hinge", official: [3500, 5000], local: [2500, 4000], chance3y: 0.15, warrantyNote: "Common wear issue on budget plastic chassis" },
    ],
    complaints: [
      { issue: "Battery life drops quickly", detail: "Owners report 3–4 hours of real use after the first year." },
      { issue: "Hinge loosens", detail: "A recurring complaint on budget HP 15 models after 1–2 years." },
      { issue: "Average display", detail: "Basic 250-nit panel: dim outdoors, washed-out colours." },
    ],
    fit: {
      college: { ok: true, note: "Fine for notes, browsing, assignments." },
      coding: { ok: true, note: "16 GB RAM handles VS Code and Android Studio." },
      gaming: { ok: false, note: "Integrated graphics only: light games at low settings." },
      editing: { ok: false, note: "Display colours and integrated GPU are weak for editing." },
    },
    alternatives: [
      { name: "Apple MacBook Air M4 (16GB, 256GB)", price: 84990, heroId: "macbook-air-m4", note: "₹25,000 more to buy, holds value much better" },
    ],
    sources: [
      { title: "Price-history.in — HP 15 fr0028TU lowest ₹52,191, average ₹59,499, highest ₹71,990", url: "https://price-history.in/product/hp-15-13th-gen-intel-core-lspRJmw8" },
      { title: "Smartprix — HP 15 (13th Gen Core i5 13420H/16GB/512GB)", url: "https://www.smartprix.com/laptops/hp-15-fr0045tu-laptop-13th-gen-core-i5-16gb-ppd14useyjuc" },
    ],
  },
  {
    id: "galaxy-s26",
    match: [["galaxy", "s26"], ["samsung", "s26"]],
    exclude: ["ultra", "plus", " fe", "s26+", "edge"],
    name: "Samsung Galaxy S26 (12GB, 256GB)",
    brand: "Samsung",
    category: "phone",
    price: 80999,
    launch: { date: "Early 2026", launchPrice: 80999 },
    timing: {
      status: "wait",
      headline: "Galaxy S27 is expected in about 2–3 months",
      successor: "Samsung Galaxy S27",
      expected: "January–February 2027 (Samsung launches the S series at the start of every year)",
      confidence: "medium",
      typicalDropPct: 18,
      detail: "Samsung has not confirmed a date, but multiple reports point to a Jan–Feb 2027 Unpacked event. The S26 typically gets a 15–20% price cut and bigger exchange offers once the S27 arrives.",
    },
    resale: {
      pct: [100, 52, 40, 30, 22, 16],
      confidence: "medium",
      basis: "Used Galaxy S24/S25 resale prices by age on Cashify and OLX. Android flagships lose ~half their value in year one.",
    },
    repairs: [
      { part: "Screen (AMOLED)", official: [15000, 19000], local: [10000, 13000], chance3y: 0.18, warrantyNote: "Samsung Care+ covers one screen damage" },
      { part: "Battery", official: [3500, 5000], local: [2500, 4000], chance3y: 0.15, warrantyNote: "" },
      { part: "Back glass", official: [4000, 6000], local: [2500, 4000], chance3y: 0.12, warrantyNote: "" },
      { part: "Motherboard", official: [25000, 40000], local: [15000, 25000], chance3y: 0.04, warrantyNote: "Covered in warranty year 1" },
    ],
    complaints: [
      { issue: "Battery smaller than rivals", detail: "Heavy users often need a top-up by evening." },
      { issue: "Slow charging for the price", detail: "Chinese brands at this price charge 2–3× faster." },
    ],
    fit: {
      college: { ok: true, note: "Compact, 7 years of software updates." },
      gaming: { ok: true, note: "Flagship chip handles every game." },
    },
    alternatives: [
      { name: "Wait for Galaxy S27 (expected ₹82,000–95,000)", price: 88000, note: "Newer, but launch price likely higher" },
      { name: "Apple iPhone 17 (256GB)", price: 99900, heroId: "iphone-17", note: "Holds resale value much better" },
    ],
    sources: [
      { title: "Digit — Galaxy S27 expected in India in early 2027", url: "https://www.digit.in/news/mobile-phones/samsung-galaxy-s27-and-galaxy-s27-plus-specs-tipped-ahead-of-launch-check-expected-india-price-launch-timeline-and-more.html" },
      { title: "Cashify — Galaxy S27 release date expected Jan/Feb 2027", url: "https://www.cashify.in/samsung-galaxy-s27-s27-plus-and-s27-pro-release-date-specs-and-price" },
      { title: "Bajaj Finserv — Galaxy S26 price ₹80,999", url: "https://www.bajajfinserv.in/samsung-galaxy-s27-price-in-india" },
    ],
  },
  {
    id: "iphone-17",
    match: [["iphone", "17"]],
    exclude: ["pro", "air", "17e", "plus"],
    name: "Apple iPhone 17 (256GB)",
    brand: "Apple",
    category: "phone",
    price: 99900,
    priceHistory: { low: 80900, avg: 86000, high: 99900, note: "Launched at ₹82,900 (Sep 2025). Apple RAISED it to ₹99,900 in Sep 2026 — today's price is the highest it has been." },
    launch: { date: "September 2025", launchPrice: 82900 },
    timing: {
      status: "neutral",
      headline: "Price went UP after a year, not down",
      successor: "iPhone 18 (standard model)",
      expected: "Rumoured for early 2027 — Apple skipped it at the Sept 2026 event",
      confidence: "low",
      typicalDropPct: 0,
      detail: "Apple increased the iPhone 17's price from ₹82,900 to ₹99,900 after the iPhone 18 Pro launch. Waiting for a price drop has not worked this cycle; bank and exchange offers on Flipkart are the main way to pay less.",
    },
    resale: {
      pct: [100, 70, 58, 48, 39, 31],
      confidence: "high",
      basis: "Used iPhone 15/16 resale prices by age on Cashify. iPhones keep the most value of any phone in India.",
    },
    repairs: [
      { part: "Screen", official: [28000, 34000], local: [12000, 18000], chance3y: 0.15, warrantyNote: "AppleCare+ cuts this to a service fee" },
      { part: "Battery", official: [9000, 10000], local: [4000, 6000], chance3y: 0.20, warrantyNote: "Health usually ~85% after 2 years" },
      { part: "Back glass", official: [15000, 20000], local: [5000, 8000], chance3y: 0.10, warrantyNote: "" },
    ],
    complaints: [
      { issue: "Expensive repairs", detail: "Out-of-warranty screen and back-glass repairs at Apple cost a large share of the phone's value." },
    ],
    fit: { college: { ok: true, note: "Strong resale means low real cost over 3 years." } },
    alternatives: [
      { name: "Samsung Galaxy S26 (256GB)", price: 80999, heroId: "galaxy-s26", note: "₹19,000 cheaper to buy" },
    ],
    sources: [
      { title: "91mobiles — Apple hikes iPhone 17 price to ₹99,900 after iPhone 18 Pro launch", url: "https://www.91mobiles.com/hub/apple-hikes-iphone-17-16-india-prices-officially/" },
      { title: "Business Today — iPhone 18 standard model skipped at Sep 2026 event", url: "https://www.businesstoday.in/technology/news/story/iphone-17-price-cut-at-apple-event-today-heres-why-its-highly-unlikely-554296-2026-09-09" },
    ],
  },
  {
    id: "lg-fridge-242-3star",
    match: [["lg", "242", "refrigerator"], ["lg", "242"], ["gl-i292rpzx"]],
    name: "LG 242 L 3 Star Smart Inverter Double Door Refrigerator (GL-I292RPZX)",
    brand: "LG",
    category: "fridge",
    price: 25990,
    launch: { date: "2024", launchPrice: null },
    timing: {
      status: "neutral",
      headline: "BEE star rules got stricter in January 2026",
      successor: "Same model re-rated under 2026 norms",
      expected: "No new model needed to buy",
      confidence: "high",
      typicalDropPct: 0,
      detail: "From 1 Jan 2026 BEE tightened refrigerator star bands, so a fridge rated '3 star' on older stock may use more power than a new 2026-rated 3-star. Check the label year printed on the star sticker.",
    },
    energy: { stars: 3, kwhYear: 240, lifespanYears: 10, kwhSource: "Approximate value for a 242 L 3-star frost-free fridge; check the BEE label on the product page" },
    resale: { pct: [100, 55, 46, 38, 31, 25], confidence: "low", basis: "Used double-door fridge listings on OLX" },
    repairs: [
      { part: "Compressor", official: [8000, 12000], local: [6000, 9000], chance3y: 0.04, warrantyNote: "LG gives 10 years warranty on the inverter compressor (part only)" },
      { part: "PCB (control board)", official: [4000, 6500], local: [2500, 4000], chance3y: 0.10, warrantyNote: "Voltage fluctuation is the main cause in India — a stabiliser helps" },
      { part: "Gas refill", official: [2500, 3500], local: [1800, 2500], chance3y: 0.08, warrantyNote: "" },
      { part: "Door gasket", official: [1500, 2500], local: [800, 1500], chance3y: 0.12, warrantyNote: "" },
    ],
    complaints: [
      { issue: "PCB failures after voltage spikes", detail: "The most common repair for inverter fridges in India." },
      { issue: "Freezer is small", detail: "Families of 4+ find the 242 L freezer section limiting." },
    ],
    fit: {
      family: { ok: true, note: "Right size for 2–3 people; tight for 4+." },
    },
    alternatives: [
      { name: "Typical 240 L 5-star double door (category estimate)", price: 31000, heroId: "fridge-5star-typical", note: "₹5,000 more to buy, uses ~30% less power" },
    ],
    sources: [
      { title: "Bajaj Finserv — LG 242 L 3 Star (GL-I292RPZX) at ₹25,990", url: "https://www.bajajfinserv.in/everything-you-need-to-know-about-bee-star-labelled-electrical-appliances" },
      { title: "Poonawalla Fincorp — BEE star bands valid Jan 2026 to Dec 2028", url: "https://poonawallafincorp.com/blogs/consumer-durable-loan/3-star-vs-5-star-refrigerators-india-energy-savings-roi" },
      { title: "Bajaj Finserv — 3 star ~311 kWh vs 5 star ~199 kWh per year", url: "https://www.bajajfinserv.in/5-star-refrigerators" },
    ],
  },
];

// Used only as a comparison target (not a specific product)
export const COMPARATORS = {
  "fridge-5star-typical": {
    id: "fridge-5star-typical",
    name: "Typical 240 L 5-star double door",
    category: "fridge",
    price: 31000,
    energy: { stars: 5, kwhYear: 165, lifespanYears: 10 },
    resale: { pct: [100, 55, 46, 38, 31, 25] },
    repairs: [
      { part: "PCB", local: [2500, 4000], chance3y: 0.10 },
      { part: "Gas refill", local: [1800, 2500], chance3y: 0.08 },
    ],
  },
};

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\- ]+/g, " ");

export function findHero(text) {
  const t = norm(text);
  if (!t.trim()) return null;
  return HEROES.find((h) => h.match.some((words) => words.every((w) => t.includes(w))) && !(h.exclude || []).some((w) => t.includes(w))) || null;
}

export function heroById(id) {
  return HEROES.find((h) => h.id === id) || COMPARATORS[id] || null;
}
