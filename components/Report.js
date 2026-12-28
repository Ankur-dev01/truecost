"use client";
import { useMemo, useState } from "react";
import { realCost, inr, confidenceLabel, mid } from "../lib/calc";
import { heroById } from "../lib/heroes";
import { normalize } from "../lib/calc";
import { TARIFFS, DEFAULT_STATE } from "../lib/tariffs";
import ResaleChart from "./ResaleChart";

const USES = { college: "College / study", coding: "Coding", gaming: "Gaming", editing: "Photo / video editing", family: "Family use" };

function Conf({ c }) {
  const l = confidenceLabel(c);
  return <span className={"badge " + (l === "High" ? "good" : l === "Low" ? "warn" : "gray")}>{l} confidence</span>;
}

export default function Report({ report, compact = false, appBase = "" }) {
  const isAppliance = report.kind === "appliance";
  const [years, setYears] = useState(isAppliance ? report.energy?.lifespanYears || 10 : 3);
  const [state, setState] = useState(DEFAULT_STATE);
  const [rate, setRate] = useState(TARIFFS[DEFAULT_STATE]);
  const fitKeys = Object.keys(report.fit || {}).filter((k) => USES[k]);
  const [use, setUse] = useState(fitKeys[0] || null);

  const cost = useMemo(() => realCost(report, { years, tariff: rate }), [report, years, rate]);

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
  const fullLink = report.mode === "curated" ? `${appBase}/report?id=${report.id}` : `${appBase}/report?q=${encodeURIComponent(report.name)}`;

  return (
    <div className={"report" + (compact ? " compact" : "")}>
      <div className="rhead">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {report.mode === "curated" ? <span className="badge">✓ Verified demo data</span> : <span className="badge live">⚡ Live AI research</span>}
            <span className="badge gray">{report.category.replace("_", " ")}</span>
            {report.launch?.date && <span className="badge gray">Launched {report.launch.date}</span>}
          </div>
          <h1>{report.name}</h1>
          <div className="muted small">
            Price now <b style={{ color: "var(--ink)" }}>{inr(report.price)}</b>
            {report.launch?.launchPrice ? <> · launch price {inr(report.launch.launchPrice)}</> : null}
          </div>
          {report.priceSource && (
            <div className="note" style={{ marginTop: 3 }}>
              <span className={"badge " + (report.priceSource.type === "estimate" ? "warn" : "good")} style={{ fontSize: 11, padding: "1px 7px", marginRight: 6 }}>
                {report.priceSource.type === "estimate" ? "Price not verified" : "✓ Price verified"}
              </span>
              {report.priceSource.label}
              {report.priceSource.url ? <> · <a href={report.priceSource.url} target="_blank" rel="noreferrer">{report.priceSource.site}</a></> : null}
              {report.priceSource.low && report.priceSource.high && report.priceSource.low !== report.priceSource.high ? <> · range {inr(report.priceSource.low)}–{inr(report.priceSource.high).replace("₹", "")}</> : null}
            </div>
          )}
          {report.priceNote && <div className="note">{report.priceNote}</div>}
        </div>
        {!compact && (
          <div style={{ display: "flex", gap: 8 }}>
            <a className="btn secondary small" href={vaultLink}>+ Add to my Vault</a>
          </div>
        )}
      </div>

      {report.warning && <div className="alert warn"><span className="ic">⚠️</span><div>{report.warning}</div></div>}

      <div className="rgrid">
        <div className="stack">
          {/* REAL COST */}
          <div className="card costcard">
            <div className="k">
              <span>Real cost of owning it</span>
              {!isAppliance ? (
                <span className="seg">
                  {[1, 2, 3, 4, 5].map((y) => (
                    <button key={y} className={y === years ? "on" : ""} onClick={() => setYears(y)}>{y}y</button>
                  ))}
                </span>
              ) : null}
            </div>
            <div className="bignum">{inr(cost.perYear)}<span> / year</span></div>
            <div style={{ fontSize: 14, opacity: 0.9 }}>
              {isAppliance
                ? `Over its typical ${cost.years}-year life, including the electricity bill.`
                : `If you keep it ${years} year${years > 1 ? "s" : ""} and then sell it.`}
            </div>
            {isAppliance && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, fontSize: 13, alignItems: "center" }}>
                <span>Your state</span>
                <select value={state} onChange={(e) => { setState(e.target.value); setRate(TARIFFS[e.target.value]); }}>
                  {Object.keys(TARIFFS).map((s) => <option key={s}>{s}</option>)}
                </select>
                <span>₹/unit</span>
                <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} style={{ width: 70 }} />
              </div>
            )}
            <div className="breakdown">
              <div className="row"><span>Price you pay</span><span>{inr(cost.price)}</span></div>
              {isAppliance && <div className="row"><span>Electricity ({cost.kwh} units/yr × ₹{rate} × {cost.years} yrs)</span><span>+ {inr(cost.electricity)}</span></div>}
              <div className="row"><span>Likely repairs (chance × cost)</span><span>+ {inr(cost.repairs)}</span></div>
              <div className="row"><span>{isAppliance ? "Resale / scrap value at the end" : `Resale value after ${years} yr`}</span><span>− {inr(cost.resale)}</span></div>
              <div className="row total"><span>Total cost over {cost.years} yrs</span><span>{inr(cost.total)}</span></div>
            </div>
          </div>

          {/* TIMING */}
          <div className={"card timing " + (report.timing?.status || "neutral")}>
            <div className="k"><span>Wait or buy now?</span><Conf c={report.timing?.confidence} /></div>
            <h3>{report.timing?.status === "wait" ? "⏳ " : report.timing?.status === "good" ? "✅ " : "ℹ️ "}{report.timing?.headline}</h3>
            <dl className="kv">
              {report.timing?.successor && <><dt>Next version</dt><dd>{report.timing.successor}</dd></>}
              {report.timing?.expected && <><dt>When</dt><dd>{report.timing.expected}</dd></>}
              {report.timing?.typicalDropPct ? <><dt>Usual price fall</dt><dd>~{report.timing.typicalDropPct}% after the new one launches (≈ {inr((report.price * report.timing.typicalDropPct) / 100)})</dd></> : null}
            </dl>
            {report.timing?.detail && <p className="small muted" style={{ margin: 0 }}>{report.timing.detail}</p>}
          </div>

          {/* PRICE CHECK */}
          {phOk && (
            <div className="card">
              <div className="k"><span>Is the discount real?</span></div>
              <div className="pricebar">
                <div className="mark" style={{ left: pos + "%" }} />
                <div className="mlabel" style={{ left: pos + "%" }}>Now {inr(report.price)}</div>
                {avgPos !== null && <div className="mark" style={{ left: avgPos + "%", background: "#94a3b8", width: 2 }} />}
                <div className="end" style={{ left: 0 }}>Lowest {inr(ph.low)}</div>
                <div className="end" style={{ right: 0 }}>Highest {inr(ph.high)}</div>
              </div>
              <p className="small" style={{ margin: 0 }}>{ph.note}</p>
              {report.mrp ? <p className="note" style={{ margin: "6px 0 0" }}>Listed MRP {inr(report.mrp)} — the price has rarely been near it.</p> : null}
            </div>
          )}

          {/* ELECTRICITY */}
          {isAppliance && (
            <div className="card">
              <div className="k"><span>Electricity bill</span>{report.energy?.stars ? <span className="badge gray">{report.energy.stars}★ BEE</span> : null}</div>
              <div className="grid2" style={{ gap: 10 }}>
                <div><div className="muted small">Per year</div><div style={{ fontSize: 22, fontWeight: 700 }}>{inr(cost.kwh * rate)}</div></div>
                <div><div className="muted small">Over {cost.years} years</div><div style={{ fontSize: 22, fontWeight: 700 }}>{inr(cost.electricity)}</div></div>
              </div>
              <p className="note" style={{ marginBottom: 0 }}>{cost.kwh} units a year. {report.energy?.kwhSource}</p>
            </div>
          )}
        </div>

        <div className="stack">
          {/* RESALE */}
          <div className="card">
            <div className="k"><span>What you'll get if you sell it</span><Conf c={report.resale?.confidence} /></div>
            <ResaleChart price={report.price} pct={report.resale.pct} highlight={isAppliance ? 5 : Math.min(5, years)} />
            <p className="note" style={{ margin: "6px 0 0" }}>{report.resale?.basis}</p>
          </div>

          {/* REPAIRS */}
          <div className="card">
            <div className="k"><span>If something breaks</span></div>
            <table className="rt">
              <thead><tr><th>Part</th><th>Service centre</th><th>Local shop</th><th>Chance (3 yrs)</th></tr></thead>
              <tbody>
                {report.repairs.map((r, i) => (
                  <tr key={i}>
                    <td><b>{r.part}</b>{r.warrantyNote ? <div className="note">{r.warrantyNote}</div> : null}</td>
                    <td>{r.official ? `${inr(r.official[0])}–${inr(r.official[1]).replace("₹", "")}` : "—"}</td>
                    <td>{r.local ? `${inr(r.local[0])}–${inr(r.local[1]).replace("₹", "")}` : "—"}</td>
                    <td>{Math.round(r.chance3y * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* COMPLAINTS */}
          {report.complaints?.length > 0 && (
            <div className="card">
              <div className="k"><span>What owners keep complaining about</span></div>
              <ul className="list">
                {report.complaints.map((c, i) => <li key={i}><b>{c.issue}</b><span className="muted">{c.detail}</span></li>)}
              </ul>
            </div>
          )}

          {/* FIT */}
          {fitKeys.length > 0 && (
            <div className="card">
              <div className="k"><span>Does it fit how you'll use it?</span></div>
              <div className="chips" style={{ justifyContent: "flex-start", marginTop: 0 }}>
                {fitKeys.map((k) => <button key={k} className={"chip" + (use === k ? " active" : "")} onClick={() => setUse(k)}>{USES[k]}</button>)}
              </div>
              {use && report.fit[use] && (
                <p style={{ margin: "12px 0 0", fontSize: 14 }}>
                  <b className={report.fit[use].ok ? "cheaper" : "dearer"}>{report.fit[use].ok ? "✓ Good fit. " : "✗ Not a great fit. "}</b>
                  {report.fit[use].note}
                </p>
              )}
            </div>
          )}

          {/* ALTERNATIVES */}
          {alts.length > 0 && (
            <div className="card">
              <div className="k"><span>Same budget, compared by real cost</span></div>
              {alts.map((a, i) => {
                const diff = a.perYear !== undefined ? a.perYear - cost.perYear : null;
                return (
                  <div className="alt" key={i}>
                    <div style={{ minWidth: 0 }}>
                      {a.heroId && heroById(a.heroId)?.match ? <a href={`${appBase}/report?id=${a.heroId}`} target={compact ? "_blank" : undefined}><b>{a.name}</b></a> : <b>{a.name}</b>}
                      <div className="note">{inr(a.price)} to buy · {a.note}</div>
                    </div>
                    <div className="per">
                      {a.perYear !== undefined ? (
                        <>
                          {inr(a.perYear)}<span className="note">/yr</span>
                          <div className={"note " + (diff > 0 ? "dearer" : "cheaper")} style={{ fontWeight: 600 }}>
                            {diff > 0 ? `${inr(diff)}/yr more` : `${inr(-diff)}/yr less`}
                          </div>
                        </>
                      ) : <span className="note">price only</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SOURCES */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="k"><span>Where these numbers come from</span>{report.engine ? <span className="badge gray">{report.engine}</span> : null}</div>
        {report.sources?.length ? (
          <ul className="list">
            {report.sources.slice(0, compact ? 4 : 10).map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}
          </ul>
        ) : <p className="note">No web sources were returned for this report — treat it as a rough estimate.</p>}
        <p className="note" style={{ marginBottom: 0 }}>
          We never tell you to buy or not buy, and no brand pays to appear here. Money maths (real cost, electricity, expected repairs) is
          calculated with fixed formulas; repair "chance × cost" uses local-shop prices. Ranges are estimates — check before you decide.
        </p>
      </div>

      {compact && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <a className="btn small" href={fullLink} target="_blank" rel="noreferrer">Open full report</a>
          <a className="btn secondary small" href={vaultLink} target="_blank" rel="noreferrer">+ Add to my Vault</a>
        </div>
      )}
    </div>
  );
}
