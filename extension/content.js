// Reads the product name and price from the page the user is viewing (nothing else),
// and shows a "Real cost" button that opens the TrueCost report in a side panel.
(function () {
  if (window.__truecostLoaded) return;
  window.__truecostLoaded = true;

  const host = location.hostname;
  const isAmazon = host.includes("amazon.");
  const isFlipkart = host.includes("flipkart.");

  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  function text(sel) {
    const el = document.querySelector(sel);
    return el ? clean(el.textContent) : "";
  }
  function priceFrom(str) {
    const m = String(str || "").replace(/,/g, "").match(/(\d{3,8})(\.\d+)?/);
    return m ? Number(m[1]) : 0;
  }

  // 1) Structured product data (schema.org JSON-LD) — most stores publish this, and it matches the shown price.
  function fromJsonLd() {
    const found = { title: "", price: 0 };
    const walk = (n) => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) return n.forEach(walk);
      const t = [].concat(n["@type"] || []).join(" ");
      if (/product/i.test(t)) {
        if (!found.title && n.name) found.title = clean(n.name);
        const offers = [].concat(n.offers || []);
        for (const o of offers) {
          const p = priceFrom(o && (o.price || o.lowPrice || (o.priceSpecification && o.priceSpecification.price)));
          if (p >= 100 && !found.price) found.price = p;
        }
      }
      if (n["@graph"]) walk(n["@graph"]);
    };
    document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
      try { walk(JSON.parse(s.textContent)); } catch (e) {}
    });
    return found;
  }

  // 2) Meta tags
  function fromMeta() {
    const m = (sel) => (document.querySelector(sel) || {}).content || "";
    return {
      title: clean(m('meta[property="og:title"]')),
      price: priceFrom(m('meta[property="product:price:amount"]') || m('meta[property="og:price:amount"]') || m('meta[itemprop="price"]')),
    };
  }

  // 3) Visible page: the main heading, and the BIGGEST "₹12,345" on screen that isn't crossed out,
  //    an MRP or an EMI. The selling price is always the largest price text, which also makes it
  //    follow the variant the user has selected (e.g. 2 TB instead of 256 GB on Flipkart).
  function fromVisible() {
    const h1 = document.querySelector("h1");
    const title = h1 ? clean(h1.textContent) : "";
    let best = null;
    const els = Array.from(document.querySelectorAll("span, div, p, strong, b, ins, bdi")).slice(0, 8000);
    for (const el of els) {
      if (el.children.length > 1) continue;
      const t = clean(el.textContent);
      if (!/^₹\s?[\d,]{3,}(\.\d{1,2})?$/.test(t)) continue;
      if (el.offsetParent === null) continue;
      const style = getComputedStyle(el);
      if ((style.textDecorationLine || "").includes("line-through")) continue;
      const ctx = clean((el.parentElement && el.parentElement.textContent) || "").toLowerCase();
      if (/mrp|emi|\/mo|per month|protect|fee/.test(ctx) && ctx.length < 80) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top + window.scrollY > 2200) continue; // product header area only
      const size = parseFloat(style.fontSize) || 0;
      if (!best || size > best.size + 0.5) best = { size, price: priceFrom(t) };
    }
    return { title, price: best ? best.price : 0 };
  }

  function readProduct() {
    let title = "", price = 0;
    if (isAmazon) {
      title = text("#productTitle");
      price = priceFrom(
        text("#corePriceDisplay_desktop_feature_div .a-price .a-offscreen") ||
        text("#corePrice_feature_div .a-price .a-offscreen") ||
        text(".a-price.priceToPay .a-offscreen") ||
        text("#priceblock_dealprice") || text("#priceblock_ourprice") ||
        text(".a-price-whole")
      );
      return { title: title.slice(0, 250), price };
    }
    const ld = fromJsonLd(), meta = fromMeta(), v = fromVisible();
    // The page heading names the selected variant; structured data often describes only the default one.
    title = (v.title && v.title.length > 10 ? v.title : "") || ld.title || meta.title;
    price = v.price || ld.price || meta.price;
    return { title: title.slice(0, 250), price };
  }

  function isProductPage() {
    if (isAmazon) return !!document.querySelector("#productTitle");
    if (isFlipkart) return /\/p\/itm/.test(location.pathname);
    const ld = fromJsonLd();
    if (ld.title && ld.price) return true;
    // stores without structured data: a product heading plus a price on the page
    const p = readProduct();
    return !!(p.title && p.title.length > 10 && p.price);
  }

  let panel, button;

  function openPanel() {
    const { title, price } = readProduct();
    if (!title) { alert("TrueCost couldn't read this product's name. Try reloading the page."); return; }
    // keep the variant id (Flipkart "pid") in the page link so we look at the same variant
    const u = new URL(location.href);
    const pid = u.searchParams.get("pid");
    const pageUrl = u.origin + u.pathname + (pid ? "?pid=" + pid : "");
    const src = chrome.runtime.getURL("panel.html") +
      "?title=" + encodeURIComponent(title) + "&price=" + (price || "") + "&url=" + encodeURIComponent(pageUrl);
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "truecost-panel";
      panel.innerHTML = '<button id="truecost-close" title="Close">×</button><iframe id="truecost-frame" allow="clipboard-write"></iframe>';
      document.documentElement.appendChild(panel);
      panel.querySelector("#truecost-close").addEventListener("click", closePanel);
    }
    panel.querySelector("#truecost-frame").src = src;
    panel.classList.add("open");
    button.classList.add("hidden");
  }

  function closePanel() {
    if (panel) panel.classList.remove("open");
    if (button) button.classList.remove("hidden");
  }

  function addButton() {
    if (button || !isProductPage()) return;
    button = document.createElement("button");
    button.id = "truecost-btn";
    button.innerHTML = '<span class="tc-mark">₹</span><span>Real cost</span>';
    button.title = "TrueCost: see the real cost of owning this";
    button.addEventListener("click", openPanel);
    document.documentElement.appendChild(button);
  }

  addButton();
  // Stores often change pages without a full reload, and load prices late
  let last = location.href, tries = 0;
  setInterval(() => {
    if (location.href !== last) {
      last = location.href; tries = 0;
      if (button) { button.remove(); button = null; }
      closePanel();
      setTimeout(addButton, 1200);
    } else if (!button && tries < 20) { tries++; addButton(); }
  }, 1500);

  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg && msg.type === "truecost-open") { if (!button) addButton(); if (button) openPanel(); reply({ ok: !!button }); }
    if (msg && msg.type === "truecost-status") reply({ product: isProductPage(), ...readProduct() });
    return true;
  });
})();
