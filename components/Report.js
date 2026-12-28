"use client";
import { useMemo, useState } from "react";
import { realCost, inr, confidenceLabel, resaleValue, normalize } from "../lib/calc";
import { heroById } from "../lib/heroes";
import { TARIFFS, DEFAULT_STATE } from "../lib/tariffs";
import ResaleChart from "./ResaleChart";
import Gauge from "./Gauge";
import NextSteps from "./NextSteps";
import { go, repairLinks } from "../lib/links";

const USES = { college: "College", coding: "Coding", gaming: "Gaming", editing: "Photo and video editing", family: "Family use" };

function Conf({ c }) {
  const l = confidenceLabel(c);
  const cls = l === "High" ? "lime" : l === "Low" ? "amber" : "";
  return <span className={"pill " + cls}><span className="dot" />{l} confidence</span>;
}

export default function Report({ report: original, compact = false, appBase = "", params = null }) {
  // The user can correct the price if we couldn't read it from the store page; every number recalculates.
  const [userPrice, setUserPrice] = useState(null);
  const [priceDraft, setPriceDraft] = useState("");
  const report = userPrice ? { ...original, price: userPrice, priceSource: { type: "user", label: "Price you entered from the store page" } } : original;
  const isAppliance = report.kind === "appliance";
  const [years, setYears] = useState(isAppliance ? report.energy?.lifespanYears || 10 : 3);
  const [state, setState] = useState(DEFAULT_STATE);
  const [rate, setRate] = useState(TARIFFS[DEFAULT_STATE]);
  const fitKeys = Object.keys(report.fit || {}).filter((k) => USES[k]);
  const [use, setUse] = useState(fitKeys[0] || null);

  const cost = useMemo(() => realCost(report, { years, tariff: rate }), [report, years, rate]);
  const gaugeYears = isAppliance ? 5 : Math.min(5, years);
  const keptPct = report.price ? (resaleValue(report, gaugeYears) / report.price) * 100 : 0;

  const alts = (report.alternatives || []).map((a) => {
    const h = a.heroId ? heroById(a.heroId) : null;
    if (!h) return { ...a };
    const hc = realCost(normalize(h), { years, tariff: rate });
    return { ...a, perYear: hc.perYear };
  });

  const ph = report.priceHistory;
  const phOk = ph && ph.low && ph.high && ph.high > ph.low;
  const pos = phOk ? Math.max(0, Math.min(100, ((report.price - ph.low) / (ph.high - ph.low)) * 100)) : 0;
  const avgPos = phOk && ph.avg ? Math.max(0, Math.min(100, ((ph.avg - ph.low) / (ph.high - ph.low)) * 100)) : null;

  const vaultLink = (() => {
    const item = { name: report.name, price: report.price, category: report.category, heroId: report.mode === "curated" ? report.id : null };
    if (typeof window === "undefined") return "#";
    return `${appBase}/vault?add=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(item)))))}`;
  })();
  // "Open full report" must ask for exactly what the sidebar asked for (same title, price and page), so the numbers match.
  const fullLink = params && (params.title || params.url)
    ? `${appBase}/report?${new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()}`
    : report.mode === "curated" ? `${appBase}/report?id=${report.id}` : `${appBase}/report?q=${encodeURIComponent(report.name)}`;
  const ps = report.priceSource;
  const maxChance = Math.max(0.01, ...report.repairs.map((r) => r.chance3y));
  const timingStatus = report.timing?.status || "neutral";

  return (
    <div className={"report" + (compact ? " compact" : "")}>
      <div className="rhead">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="chips">
            {report.mode === "curated" ? <span className="pill lime">Checked by our team</span> : <span className="pill peri">Researched live</span>}
            <span className="pill" style={{ textTransform: "capitalize" }}>{report.category.replace("_", " ")}</span>
            {report.launch?.date && <span className="pill">Launched {report.launch.date}</span>}
          </div>
          <h1>{report.name}</h1>
          <div className="pricerow">
            <span className="now num">{inr(report.price)}</span>
            {report.launch?.launchPrice ? <span className="muted small">Launched at {inr(report.launch.launchPrice)}</span> : null}
          </div>
          {ps && (
            <div className="pricesrc">
              <span className={"pill " + (ps.type === "estimate" ? "amber" : ps.type === "user" ? "peri" : "lime")}><span className="dot" />{ps.type === "estimate" ? "Price not verified" : ps.type === "user" ? "Your price" : "Price verified"}</span>
              <span>{ps.label}</span>
              {ps.url ? <a href={ps.url} target="_blank" rel="noreferrer">{ps.site}</a> : null}
              {ps.low && ps.high && ps.low !== ps.high ? <span>({inr(ps.low)} to {inr(ps.high)})</span> : null}
            </div>
          )}
          {report.priceNote && <div className="note" style={{ marginTop: 6 }}>{report.priceNote}</div>}
          {(ps?.type === "estimate" || ps?.type === "user") && (
            <form className="fixprice" onSubmit={(e) => { e.preventDefault(); const n = Number(String(priceDraft).replace(/[^\d]/g, "")); if (n >= 100) setUserPrice(n); }}>
              <label htmlFor="fixprice">{ps.type === "user" ? "Update the price" : "See a different price on the store page? Enter it and everything recalculates"}</label>
              <span className="fp-field"><span>₹</span><input id="fixprice" inputMode="numeric" placeholder={String(report.price)} value={priceDraft} onChange={(e) => setPriceDraft(e.target.value)} /></span>
              <button className="btn small" type="submit">Use this price</button>
            </form>
          )}
        </div>
        {!compact && <a className="btn ghost small" href={vaultLink}>Add to my Vault</a>}
      </div>

      {report.warning && <div className="alert warn"><span className="dot" /><div>{report.warning}</div></div>}

      <div className="grid">
        {/* REAL COST */}
        <section className="panel costpanel span-7">
          <div className="panel-head">
            <h2>What it really costs you</h2>
            {!isAppliance && (
              <span className="seg" role="group" aria-label="Years you keep it">
                {[1, 2, 3, 4, 5].map((y) => (
                  <button key={y} className={y === years ? "on" : ""} onClick={() => setYears(y)} aria-pressed={y === years}>{y} yr</button>
                ))}
              </span>
            )}
          </div>
          <div className="big num">{inr(cost.perYear)}<small>a year</small></div>
          <div className="muted">
            {isAppliance ? `Spread over its usual ${cost.years}-year life, electricity included.` : `If you keep it ${years} year${years > 1 ? "s" : ""}, then sell it.`}
          </div>
          {isAppliance && (
            <div className="statefield">
              <span>Electricity rate for</span>
              <select value={state} onChange={(e) => { setState(e.target.value); setRate(TARIFFS[e.target.value]); }} aria-label="Your state">
                {Object.keys(TARIFFS).map((s) => <option key={s}>{s}</option>)}
              </select>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} style={{ width: 74 }} aria-label="Rupees per unit" />
              <span>₹ per unit</span>
            </div>
          )}
          <div className="ledger">
            <div className="row"><span>You pay</span><span>{inr(cost.price)}</span></div>
            {isAppliance && <div className="row"><span>Electricity, {cost.kwh} units a year for {cost.years} years</span><span>+ {inr(cost.electricity)}</span></div>}
            <div className="row"><span>Repairs you'll likely need</span><span>+ {inr(cost.repairs)}</span></div>
            <div className="row"><span>{isAppliance ? "What you get back at the end" : `What you get back after ${years} year${years > 1 ? "s" : ""}`}</span><span>− {inr(cost.resale)}</span></div>
            <div className="row total"><span>Total over {cost.years} years</span><span>{inr(cost.total)}</span></div>
          </div>
        </section>

        {/* GAUGE */}
        <section className="panel span-5">
          <div className="panel-head"><h2>Money that comes back</h2><Conf c={report.resale?.confidence} /></div>
          <div className="gaugewrap">
            <Gauge value={keptPct} />
            <div className="pct num">{Math.round(keptPct)}%</div>
            <div className="scale"><span>0%</span><span>100%</span></div>
            <div className="cap">of the price comes back if you sell it after {gaugeYears} year{gaugeYears > 1 ? "s" : ""}, about <b style={{ color: "var(--text)" }}>{inr(resaleValue(report, gaugeYears))}</b></div>
          </div>
        </section>

        {/* TIMING */}
        <section className={"panel timing span-6 " + timingStatus}>
          <div className="panel-head">
            <h2>{timingStatus === "wait" ? "Worth waiting?" : "Is this a good time?"}</h2>
            <Conf c={report.timing?.confidence} />
          </div>
          <h3>{report.timing?.headline}</h3>
          <dl className="facts">
            {report.timing?.successor && <><dt>Next version</dt><dd>{report.timing.successor}</dd></>}
            {report.timing?.expected && <><dt>Expected</dt><dd>{report.timing.expected}</dd></>}
            {report.timing?.typicalDropPct ? <><dt>Usual price fall</dt><dd className="num">About {report.timing.typicalDropPct}% after the new one arrives, roughly {inr((report.price * report.timing.typicalDropPct) / 100)}</dd></> : null}
          </dl>
          {report.timing?.detail && <p className="note" style={{ margin: 0 }}>{report.timing.detail}</p>}
        </section>

        {/* PRICE CHECK or ELECTRICITY */}
        {phOk ? (
          <section className="panel span-6">
            <div className="panel-head"><h2>Is the discount real?</h2></div>
            <div className="pricebar">
              <div className="mark" style={{ left: pos + "%" }} />
              <div className="mlabel" style={{ left: pos + "%" }}>Today {inr(report.price)}</div>
              {avgPos !== null && <div className="avg" style={{ left: avgPos + "%" }} title="Usual price" />}
              <div className="end" style={{ left: 0 }}>Lowest {inr(ph.low)}</div>
              <div className="end" style={{ right: 0 }}>Highest {inr(ph.high)}</div>
            </div>
            <p style={{ margin: 0, fontSize: 14.5 }}>{ph.note}</p>
            {report.mrp ? <p className="note" style={{ margin: "8px 0 0" }}>Listed MRP is {inr(report.mrp)}, but it has rarely sold near that.</p> : null}
          </section>
        ) : isAppliance ? null : (
          <section className="panel span-6">
            <div className="panel-head"><h2>What owners keep reporting</h2></div>
            <Complaints report={report} />
          </section>
        )}

        {isAppliance && (
          <section className="panel span-6">
            <div className="panel-head"><h2>Electricity bill</h2>{report.energy?.stars ? <span className="pill">{report.energy.stars}-star BEE label</span> : null}</div>
            <div style={{ display: "flex", gap: 36, flexWrap: "wrap" }}>
              <div><div className="note">Every year</div><div className="num" style={{ fontSize: 30, fontWeight: 650 }}>{inr(cost.kwh * rate)}</div></div>
              <div><div className="note">Over {cost.years} years</div><div className="num" style={{ fontSize: 30, fontWeight: 650 }}>{inr(cost.electricity)}</div></div>
            </div>
            <p className="note" style={{ marginBottom: 0 }}>{cost.kwh} units a year. {report.energy?.kwhSource}</p>
          </section>
        )}

        {/* RESALE CHART */}
        <section className="panel span-6">
          <div className="panel-head"><h2>What it's worth each year</h2></div>
          <ResaleChart price={report.price} pct={report.resale.pct} highlight={gaugeYears} />
          <p className="note" style={{ margin: "8px 0 0" }}>{report.resale?.basis}</p>
          {report.market && (report.market.used || report.market.buyback || report.market.refurb) && (
            <div className="market">
              {report.market.used && <div><span className="note">Used, on OLX</span><b className="num">{inr(report.market.used.value)}</b></div>}
              {report.market.buyback && <div><span className="note">Cashify buys at</span><b className="num">up to {inr(report.market.buyback.value)}</b></div>}
              {report.market.refurb && <div><span className="note">Refurbished from</span><b className="num">{inr(report.market.refurb.value)}</b></div>}
            </div>
          )}
        </section>

        {/* REPAIRS */}
        <section className="panel span-6">
          <div className="panel-head"><h2>If something breaks</h2></div>
          <table className="rt">
            <thead><tr><th>Part</th><th>Service centre</th><th>Local shop</th><th>Chance</th></tr></thead>
            <tbody>
              {report.repairs.map((r, i) => (
                <tr key={i}>
                  <td><b>{r.part}</b>{r.warrantyNote ? <div className="note">{r.warrantyNote}</div> : null}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.official ? `${inr(r.official[0])}–${inr(r.official[1]).slice(1)}` : "Not listed"}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.local ? `${inr(r.local[0])}–${inr(r.local[1]).slice(1)}` : "Not listed"}</td>
                  <td><span className="chance"><i style={{ width: Math.max(6, (r.chance3y / maxChance) * 44) }} />{Math.round(r.chance3y * 100)}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ns-links" style={{ marginTop: 16 }}>
            {repairLinks(report.brand, report.category).map((r, i) => (
              <a key={r.url} className={"btn small" + (i ? " ghost" : "")} href={`${appBase}${go(r.url, i === 2 || /warranty/i.test(r.label) ? "protect" : "repair", r.partner)}`} target="_blank" rel="noreferrer sponsored">{r.label}</a>
            ))}
          </div>
        </section>

        {(phOk || isAppliance) && report.complaints?.length > 0 && (
          <section className="panel span-6">
            <div className="panel-head"><h2>What owners keep reporting</h2></div>
            <Complaints report={report} />
          </section>
        )}

        {/* FIT */}
        {fitKeys.length > 0 && (
          <section className="panel span-6">
            <div className="panel-head"><h2>Does it suit how you'll use it?</h2></div>
            <div className="chips">
              {fitKeys.map((k) => <button key={k} className={"chip" + (use === k ? " active" : "")} onClick={() => setUse(k)} aria-pressed={use === k}>{USES[k]}</button>)}
            </div>
            {use && report.fit[use] && (
              <p style={{ margin: "16px 0 0", fontSize: 15 }}>
                <b className={report.fit[use].ok ? "cheaper" : "dearer"}>{report.fit[use].ok ? "Good fit. " : "Not a great fit. "}</b>
                {report.fit[use].note}
              </p>
            )}
          </section>
        )}

        {/* ALTERNATIVES */}
        {alts.length > 0 && (
          <section className="panel span-12">
            <div className="panel-head"><h2>Same budget, compared by real cost</h2></div>
            {alts.map((a, i) => {
              const diff = a.perYear !== undefined ? a.perYear - cost.perYear : null;
              return (
                <div className="alt" key={i}>
                  <div style={{ minWidth: 0 }}>
                    {a.heroId && heroById(a.heroId)?.match ? <a href={`${appBase}/report?id=${a.heroId}`} target={compact ? "_blank" : undefined}><b>{a.name}</b></a> : <b>{a.name}</b>}
                    <div className="note">{inr(a.price)} to buy. {a.note}</div>
                  </div>
                  <div className="per num">
                    {a.perYear !== undefined ? (
                      <>
                        {inr(a.perYear)}<span className="note"> a year</span>
                        <div className={"delta " + (diff > 0 ? "dearer" : "cheaper")}>{diff > 0 ? `${inr(diff)} more a year` : `${inr(-diff)} less a year`}</div>
                      </>
                    ) : <span className="note">Price only</span>}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ACTIONS: after the analysis, not before it */}
        <div className="span-12"><NextSteps report={report} appBase={appBase} resaleAtYears={resaleValue(report, 1)} /></div>

        {/* SOURCES */}
        <section className="panel span-12">
          <div className="panel-head"><h2>Where these numbers come from</h2>{report.engine ? <span className="pill">{report.engine}</span> : null}</div>
          {report.sources?.length ? (
            <ul className="sources">
              {report.sources.slice(0, compact ? 4 : 12).map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}
            </ul>
          ) : <p className="note">No web sources came back for this report, so treat it as a rough estimate.</p>}
          <p className="note" style={{ marginBottom: 0, marginTop: 14, maxWidth: "80ch" }}>
            We never tell you to buy or not, and no brand pays to appear here. Real cost, electricity and likely repairs are worked out with fixed
            formulas; repair estimates use local-shop prices. Ranges are estimates, so check before you decide.
          </p>
        </section>
      </div>

      {compact && (
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <a className="btn small" href={fullLink} target="_blank" rel="noreferrer">Open full report</a>
          <a className="btn ghost small" href={vaultLink} target="_blank" rel="noreferrer">Add to my Vault</a>
        </div>
      )}
    </div>
  );
}

function Complaints({ report }) {
  if (!report.complaints?.length) return <p className="note" style={{ margin: 0 }}>No repeated owner complaints found.</p>;
  return (
    <ul className="list">
      {report.complaints.map((c, i) => <li key={i}><b>{c.issue}</b><span className="muted">{c.detail}</span></li>)}
    </ul>
  );
}
