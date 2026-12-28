"use client";
import { inr } from "../lib/calc";
import { go, searchLinks, refurbLinks, sellLinks } from "../lib/links";

// Turns the report into a decision: buy new (cheapest store first), buy refurbished,
// buy the newer model, or sell the one you have. Every button goes through /go.
export default function NextSteps({ report, appBase = "", resaleAtYears }) {
  const q = report.name;
  const offers = report.offers || [];
  const m = report.market || {};
  const s = searchLinks(q);
  const link = (url, kind, partner) => `${appBase}${go(url, kind, partner)}`;
  const isOld = report.timing?.status === "wait" || !!report.newerModel;
  const refurbSave = m.refurb ? report.price - m.refurb.value : 0;

  return (
    <section className="nextsteps" aria-label="Your next step">
      <div className="ns-head">
        <h2>Ready to decide?</h2>
        <span className="note">Store prices are read live from each product page and sorted cheapest first. Some links earn us a small commission, which never changes the order.</span>
      </div>
      <div className="ns-grid">
        {/* BUY NEW */}
        <div className="ns-card">
          <div className="ns-title">Buy it new</div>
          {offers.length ? (
            <ul className="offers">
              {offers.map((o, i) => (
                <li key={o.store}>
                  <span className="o-store">{o.store}{o.here ? <span className="note"> (this page)</span> : null}</span>
                  <span className="o-price num">{inr(o.price)}</span>
                  <a className={"btn small" + (i === 0 ? "" : " ghost")} href={link(o.url, "buy", o.store)} target="_blank" rel="noreferrer sponsored">
                    {o.here ? "Buy here" : i === 0 ? "Buy cheapest" : "Buy"}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ns-links">
              <p className="note" style={{ margin: "0 0 4px", flexBasis: "100%" }}>We couldn't confirm this exact model and variant at other stores right now, so here are searches instead of prices.</p>
              <a className="btn small ghost" href={link(s.amazon, "buy", "Amazon")} target="_blank" rel="noreferrer sponsored">Search Amazon</a>
              <a className="btn small ghost" href={link(s.flipkart, "buy", "Flipkart")} target="_blank" rel="noreferrer sponsored">Search Flipkart</a>
              <a className="btn small ghost" href={link(s.croma, "buy", "Croma")} target="_blank" rel="noreferrer sponsored">Search Croma</a>
            </div>
          )}
        </div>

        {/* REFURBISHED / USED */}
        {(m.refurb || isOld) && (report.category === "laptop" || report.category === "phone" || report.category === "tablet") && (
          <div className={"ns-card" + (isOld ? " ns-highlight" : "")}>
            <div className="ns-title">{isOld ? "Smarter: buy it refurbished" : "Buy it refurbished"}</div>
            {m.refurb ? (
              <p className="ns-big num">From {inr(m.refurb.value)}{refurbSave > 1000 ? <span className="cheaper"> save {inr(refurbSave)}</span> : null}</p>
            ) : <p className="note">{report.newerModel ? "This model is a generation old, so refurbished units with warranty usually cost much less." : "A newer model is coming soon. Until then, a refurbished unit with warranty costs much less than new."}</p>}
            <div className="ns-links">
              {[
                ...(m.refurb?.best?.url ? [{ label: /renewed-|\/dp\/|\/p\/itm/.test(m.refurb.best.url) ? "See this refurbished unit" : "See refurbished listings", url: m.refurb.best.url, partner: /cashify/.test(m.refurb.best.url) ? "Cashify" : "Store" }] : []),
                ...refurbLinks(q, report.category).filter((r) => !(m.refurb?.best?.url && r.partner === "Cashify")),
              ].map((r, i) => (
                <a key={r.url} className={"btn small" + (i ? " ghost" : "")} href={link(r.url, "refurb", r.partner)} target="_blank" rel="noreferrer sponsored">{r.label}</a>
              ))}
            </div>
          </div>
        )}

        {/* NEWER MODEL */}
        {report.newerModel && (
          <div className="ns-card">
            <div className="ns-title">Or get the newer model</div>
            <p style={{ margin: "0 0 4px", fontWeight: 600 }}>{report.newerModel.name}</p>
            {report.newerModel.price ? (
              <p className="note" style={{ marginTop: 0 }}>
                About {inr(report.newerModel.price)}
                {report.newerModel.price > report.price ? `, ${inr(report.newerModel.price - report.price)} more than this one` : `, ${inr(report.price - report.newerModel.price)} less than this one`}.
                {report.newerModel.note ? ` ${report.newerModel.note}` : ""}
              </p>
            ) : <p className="note" style={{ marginTop: 0 }}>{report.newerModel.note}</p>}
            <div className="ns-links">
              <a className="btn small ghost" href={link(searchLinks(report.newerModel.name).amazon, "buy-newer", "Amazon")} target="_blank" rel="noreferrer sponsored">Amazon</a>
              <a className="btn small ghost" href={link(searchLinks(report.newerModel.name).flipkart, "buy-newer", "Flipkart")} target="_blank" rel="noreferrer sponsored">Flipkart</a>
              <a className="btn small ghost" href={`${appBase}/report?q=${encodeURIComponent(report.newerModel.name)}`}>Compare its real cost</a>
            </div>
          </div>
        )}

        {/* SELL */}
        <div className="ns-card">
          <div className="ns-title">Already own one? Sell it</div>
          {m.sellNow ? (
            <p className="ns-big num">Worth about {inr(m.sellNow)} today</p>
          ) : resaleAtYears ? (
            <p className="note" style={{ marginTop: 0 }}>A one-year-old unit fetches about {inr(resaleAtYears)}.</p>
          ) : null}
          <div className="ns-links">
            {[
              ...(m.buyback?.sources?.[0]?.url ? [{ label: "Get the exact quote on Cashify", url: m.buyback.sources[0].url, partner: "Cashify" }] : []),
              ...sellLinks(q, report.category).filter((r) => !(m.buyback?.sources?.[0]?.url && r.partner === "Cashify")),
            ].map((r, i) => (
              <a key={r.url} className={"btn small" + (i ? " ghost" : "")} href={link(r.url, "sell", r.partner)} target="_blank" rel="noreferrer sponsored">{r.label}</a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
