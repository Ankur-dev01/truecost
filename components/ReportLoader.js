"use client";
import { useEffect, useState } from "react";
import Report from "./Report";

const STEPS = [
  "Identifying the exact model",
  "Finding second-hand resale prices",
  "Checking repair and spare-part costs",
  "Looking for upcoming launches and newer chips",
  "Reading what owners complain about",
  "Calculating the real cost",
];

export default function ReportLoader({ params, compact = false }) {
  const [state, setState] = useState({ loading: true });
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(params) + attempt;

  useEffect(() => {
    let alive = true;
    setState({ loading: true });
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2200);
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    const getOnce = () =>
      fetch(`/api/report?${qs}`).then(async (r) => {
        const txt = await r.text();
        try { return JSON.parse(txt); } catch { return { error: "The AI service took too long to answer. Please try again.", code: "BUSY" }; }
      });
    // Try twice automatically before showing an error
    getOnce()
      .then((d) => (d && d.code === "BUSY" ? getOnce() : d))
      .then((data) => alive && setState({ loading: false, data }))
      .catch(() => alive && setState({ loading: false, data: { error: "Couldn't reach the server. Check your internet and try again.", code: "BUSY" } }))
      .finally(() => clearInterval(t));
    return () => { alive = false; clearInterval(t); };
  }, [key]); // eslint-disable-line

  if (state.loading) {
    return (
      <div className="loading" role="status" aria-live="polite">
        <div className="pulse" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <h2>Researching {params.title || params.q || "this product"}</h2>
        <div className="muted small">New products take 20 to 40 seconds the first time. After that they open instantly.</div>
        <ul className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? "done" : i === step ? "on" : ""}>
              <span className="dot" style={{ color: i < step ? "var(--lime)" : i === step ? "var(--text)" : "var(--line)" }} />{s}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const d = state.data;
  if (!d || d.error) {
    const t = compact ? "_blank" : undefined;
    return (
      <div style={{ padding: "40px 0" }}>
        <div className="err">
          <div style={{ fontWeight: 600, fontSize: 16 }}>{d?.error || "Something went wrong."}</div>
          {d?.code !== "NOT_PRODUCT" && <div style={{ marginTop: 14 }}><button className="btn small" onClick={() => setAttempt((a) => a + 1)}>Try again</button></div>}
          <div className="chips" style={{ marginTop: 16 }}>
            <span className="note" style={{ alignSelf: "center" }}>Or open a checked product:</span>
            <a className="chip" href="/report?id=macbook-air-m4" target={t}>MacBook Air M4</a>
            <a className="chip" href="/report?id=hp-15-i5" target={t}>HP 15</a>
            <a className="chip" href="/report?id=galaxy-s26" target={t}>Galaxy S26</a>
            <a className="chip" href="/report?id=lg-fridge-242-3star" target={t}>LG fridge</a>
          </div>
        </div>
      </div>
    );
  }
  return <Report report={d} compact={compact} params={params} appBase={typeof window !== "undefined" ? window.location.origin : ""} />;
}
