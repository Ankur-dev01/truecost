"use client";
import { useEffect, useState } from "react";
import { heroById } from "../../../lib/heroes";
import { DEFAULT_RESALE, inr } from "../../../lib/calc";
import { sellSignalFor } from "../../../lib/signals";
import { go, sellLinks, repairLinks } from "../../../lib/links";

const KEY = "tc_vault_v1";
const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const daysUntil = (d) => Math.ceil((new Date(d).getTime() - Date.now()) / DAY);

function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
function save(items) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} }

function demoItems() {
  const today = new Date();
  return [
    { id: "d1", name: "Samsung Galaxy S25 (256GB)", category: "phone", price: 80999, boughtOn: "2025-03-10", returnDays: 7, warrantyMonths: 12 },
    { id: "d2", name: "Apple MacBook Air 13\" (M4, 16GB, 256GB)", category: "laptop", price: 84990, heroId: "macbook-air-m4", boughtOn: iso(addDays(today, -6)), returnDays: 10, warrantyMonths: 12 },
    { id: "d3", name: "LG 242 L 3 Star Double Door Refrigerator", category: "fridge", price: 25990, heroId: "lg-fridge-242-3star", boughtOn: iso(addDays(addMonths(today, -12), 9)), returnDays: 10, warrantyMonths: 12 },
  ];
}

function valueNow(item) {
  const hero = item.heroId ? heroById(item.heroId) : null;
  const curve = hero?.resale?.pct || DEFAULT_RESALE[item.category] || DEFAULT_RESALE.other;
  const age = Math.max(0, (Date.now() - new Date(item.boughtOn).getTime()) / (365 * DAY));
  const lo = Math.min(5, Math.floor(age)), hi = Math.min(5, Math.ceil(age));
  const pct = lo === hi ? curve[lo] : curve[lo] + (curve[hi] - curve[lo]) * (age - lo);
  return { value: (item.price * pct) / 100, age };
}

function alertsFor(item) {
  const out = [];
  const ret = addDays(item.boughtOn, item.returnDays || 7);
  const rd = daysUntil(ret);
  if (rd >= 0 && rd <= 5) out.push({ level: "bad", ic: "↩️", urgency: rd, text: <>Return window for <b>{item.name}</b> closes in <b>{rd} day{rd === 1 ? "" : "s"}</b> ({fmt(ret)}). Not happy with it? Act now.</> });
  const war = addMonths(item.boughtOn, item.warrantyMonths || 12);
  const wd = daysUntil(war);
  if (wd >= 0 && wd <= 45) out.push({ level: "warn", ic: "🛡️", urgency: wd, text: <>Warranty on <b>{item.name}</b> ends in <b>{wd} days</b> ({fmt(war)}). Last chance to buy extended warranty, so get any faults checked before then.
        <span className="ns-links" style={{ marginTop: 10 }}><a className="btn small ghost" href={go("https://onsitego.com/", "protect", "Onsitego")} target="_blank" rel="noreferrer sponsored">Extend the warranty</a></span></> });
  const sig = sellSignalFor(item.name);
  const ownedDays = (Date.now() - new Date(item.boughtOn).getTime()) / DAY;
  if (sig && ownedDays > 270) {
    const sd = daysUntil(sig.date);
    if (sd > 0 && sd <= 120) {
      const { value } = valueNow(item);
      const loss = value * sig.drop;
      out.push({ level: "good", ic: "💰", urgency: sd + 10, text: <><b>Best time to sell your {item.name.split("(")[0].trim()}:</b> the <b>{sig.event}</b> is expected around {fmt(sig.date)} (~{Math.round(sd / 7)} weeks). Resale usually drops ~{Math.round(sig.drop * 100)}% after that. Selling before then keeps about <b>{inr(loss)}</b> more in your pocket. <span className="note" style={{ display: "block", marginTop: 4 }}>{sig.confidence} confidence. {sig.basis}</span>
        <span className="ns-links" style={{ marginTop: 10 }}>{sellLinks(item.name, item.category).map((l, i) => <a key={l.url} className={"btn small" + (i ? " ghost" : "")} href={go(l.url, "sell", l.partner)} target="_blank" rel="noreferrer sponsored">{l.label}</a>)}</span></> });
    }
  }
  return out;
}

export default function Vault() {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    let cur = load();
    if (sp.get("demo")) { cur = demoItems(); save(cur); }
    const add = sp.get("add");
    if (add) {
      try {
        const it = JSON.parse(decodeURIComponent(escape(atob(add))));
        setDraft({ ...it, boughtOn: iso(new Date()), returnDays: 10, warrantyMonths: 12 });
      } catch {}
    }
    if (sp.get("demo") || add) window.history.replaceState(null, "", "/vault");
    setItems(cur);
    setReady(true);
  }, []);

  const update = (next) => { setItems(next); save(next); };
  const alerts = items.flatMap(alertsFor).sort((a, b) => a.urgency - b.urgency);

  return (
    <main className="container" style={{ paddingTop: 40, paddingBottom: 72 }}>
      <div className="rhead">
        <div>
          <h1 style={{ fontSize: 34, margin: 0, letterSpacing: "-0.04em", fontWeight: 650 }}>My Vault</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>Everything you own, what it's worth today, and when to act.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn ghost small" onClick={() => setDraft({ name: "", category: "phone", price: "", boughtOn: iso(new Date()), returnDays: 10, warrantyMonths: 12 })}>+ Add item</button>
          <button className="btn ghost small" onClick={() => update(demoItems())}>Load demo</button>
        </div>
      </div>

      {draft && (
        <div className="panel" style={{ marginBottom: 18 }}>
          <div className="panel-head"><h2>Add something you bought</h2></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Product<input className="input" style={{ width: "100%" }} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Category
              <select className="input" style={{ width: "100%" }} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {["laptop", "phone", "tablet", "tv", "fridge", "washing_machine", "ac", "other"].map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
              </select>
            </label>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Price paid (₹)<input className="input" style={{ width: "100%" }} type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} /></label>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Bought on<input className="input" style={{ width: "100%" }} type="date" value={draft.boughtOn} onChange={(e) => setDraft({ ...draft, boughtOn: e.target.value })} /></label>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Return window (days)<input className="input" style={{ width: "100%" }} type="number" value={draft.returnDays} onChange={(e) => setDraft({ ...draft, returnDays: Number(e.target.value) })} /></label>
            <label className="small muted" style={{ display: "grid", gap: 6 }}>Warranty (months)<input className="input" style={{ width: "100%" }} type="number" value={draft.warrantyMonths} onChange={(e) => setDraft({ ...draft, warrantyMonths: Number(e.target.value) })} /></label>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="btn small" disabled={!draft.name || !draft.price} onClick={() => { update([{ ...draft, id: "i" + Date.now() }, ...items]); setDraft(null); }}>Save</button>
            <button className="btn ghost small" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: "0 0 12px" }}>Needs your attention</h2>
          {alerts.map((a, i) => <div key={i} className={"alert " + a.level}><span className="dot" /><div>{a.text}</div></div>)}
        </div>
      )}

      {ready && items.length === 0 && !draft && (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <p style={{ marginTop: 0 }}>Your Vault is empty.</p>
          <p className="muted small">Add things you own, or open any product report and tap “Add to my Vault”.</p>
          <button className="btn" onClick={() => update(demoItems())}>Load a demo Vault</button>
        </div>
      )}

      {items.length > 0 && (
        <div className="panel">
          <table className="rt">
            <thead><tr><th>Product</th><th>Bought</th><th>Paid</th><th>Worth today (est.)</th><th>Warranty until</th><th></th></tr></thead>
            <tbody>
              {items.map((it) => {
                const { value } = valueNow(it);
                return (
                  <tr key={it.id}>
                    <td><b>{it.name}</b><div className="note" style={{ textTransform: "capitalize" }}>{it.category.replace("_", " ")}</div></td>
                    <td>{fmt(it.boughtOn)}</td>
                    <td>{inr(it.price)}</td>
                    <td><b style={{ color: "var(--lime)" }}>{inr(value)}</b><div className="note">{Math.round((value / it.price) * 100)}% of what you paid</div></td>
                    <td>{fmt(addMonths(it.boughtOn, it.warrantyMonths || 12))}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a className="btn small" href={go(sellLinks(it.name, it.category)[0].url, "sell", "Cashify")} target="_blank" rel="noreferrer sponsored">Sell</a>{" "}
                      <a className="btn ghost small" href={go(repairLinks("", it.category)[0].url, "repair", repairLinks("", it.category)[0].partner)} target="_blank" rel="noreferrer sponsored">Repair</a>{" "}
                      <button className="btn ghost small" onClick={() => update(items.filter((x) => x.id !== it.id))}>Remove</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="note" style={{ marginBottom: 0 }}>Saved only in this browser. Values use resale curves for each model or category.</p>
        </div>
      )}
    </main>
  );
}
