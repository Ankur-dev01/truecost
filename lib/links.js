// Every outgoing "action" link goes through /go so clicks are counted and partner (affiliate)
// codes are added. Stores are always sorted by price — never by commission.

const enc = encodeURIComponent;
const slug = (q) => String(q || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const STORE_NAMES = {
  "amazon.in": "Amazon", "flipkart.com": "Flipkart", "croma.com": "Croma", "reliancedigital.in": "Reliance Digital",
  "vijaysales.com": "Vijay Sales", "tatacliq.com": "Tata CLiQ", "jiomart.com": "JioMart", "cashify.in": "Cashify",
  "olx.in": "OLX", "samsung.com": "Samsung", "apple.com": "Apple", "mi.com": "Xiaomi", "oneplus.in": "OnePlus",
  "poorvika.com": "Poorvika", "sangeethamobiles.com": "Sangeetha", "smartprix.com": "Smartprix", "91mobiles.com": "91mobiles",
};

export function storeName(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    const key = Object.keys(STORE_NAMES).find((k) => h === k || h.endsWith("." + k));
    return key ? STORE_NAMES[key] : h;
  } catch { return "Store"; }
}

// Price-comparison / review sites are not stores: we don't send people there to "buy".
export const isStore = (url) => !/smartprix|91mobiles|mysmartprice|pricehistory|price-history|pricebaba|gadgets360|digit\.in/.test(String(url));

export function go(url, kind, partner) {
  return `/go?to=${enc(url)}&kind=${enc(kind)}&p=${enc(partner || storeName(url))}`;
}

export const searchLinks = (q) => ({
  amazon: `https://www.amazon.in/s?k=${enc(q)}`,
  flipkart: `https://www.flipkart.com/search?q=${enc(q)}`,
  croma: `https://www.croma.com/searchB?q=${enc(q)}`,
  reliance: `https://www.reliancedigital.in/search?q=${enc(q)}`,
});

export function refurbLinks(q, category) {
  const cash = category === "laptop" ? "https://www.cashify.in/buy-refurbished-laptops" : "https://www.cashify.in/buy-refurbished-mobile-phones";
  return [
    { label: "Cashify (refurbished, warranty)", url: cash, partner: "Cashify" },
    { label: "Amazon Renewed", url: `https://www.amazon.in/s?k=${enc(q + " renewed")}`, partner: "Amazon" },
    { label: "OLX (used, from owners)", url: `https://www.olx.in/items/q-${slug(q)}`, partner: "OLX" },
  ];
}

export function sellLinks(q, category) {
  const cash = category === "laptop" ? "https://www.cashify.in/sell-old-laptop" : category === "phone" || category === "tablet" ? "https://www.cashify.in/sell-old-mobile-phone" : "https://www.cashify.in";
  return [
    { label: "Get an instant quote on Cashify", url: cash, partner: "Cashify" },
    { label: "Sell to a buyer on OLX", url: "https://www.olx.in/post", partner: "OLX" },
  ];
}

const BRAND_SERVICE = {
  apple: "https://support.apple.com/en-in/repair",
  samsung: "https://www.samsung.com/in/support/",
  lg: "https://www.lg.com/in/support",
  hp: "https://support.hp.com/in-en",
  dell: "https://www.dell.com/support/home/en-in",
  lenovo: "https://pcsupport.lenovo.com/in/en",
  xiaomi: "https://www.mi.com/in/service/",
  oneplus: "https://www.oneplus.in/support",
  sony: "https://www.sony.co.in/electronics/support",
};

export function repairLinks(brand, category) {
  const out = [];
  if (category === "laptop") out.push({ label: "Book a laptop repair with Cashify", url: "https://www.cashify.in/laptop-repair", partner: "Cashify" });
  else if (category === "phone" || category === "tablet") out.push({ label: "Doorstep repair with Cashify", url: "https://www.cashify.in/repair", partner: "Cashify" });
  else out.push({ label: "Book a technician on Urban Company", url: "https://www.urbancompany.com/", partner: "Urban Company" });
  const b = String(brand || "").toLowerCase().split(/\s+/)[0];
  if (BRAND_SERVICE[b]) out.push({ label: `Official ${brand} service`, url: BRAND_SERVICE[b], partner: brand });
  out.push({ label: "Extended warranty from Onsitego", url: "https://onsitego.com/", partner: "Onsitego" });
  return out;
}

// Hosts we will redirect to (prevents /go being used as an open redirect)
export const ALLOWED_HOSTS = [
  "amazon.in", "flipkart.com", "croma.com", "reliancedigital.in", "vijaysales.com", "tatacliq.com", "jiomart.com",
  "cashify.in", "olx.in", "samsung.com", "apple.com", "mi.com", "oneplus.in", "poorvika.com", "sangeethamobiles.com",
  "lg.com", "hp.com", "dell.com", "lenovo.com", "asus.com", "sony.co.in", "onsitego.com", "urbancompany.com",
  "bajajelectronics.com", "haier.com",
];
