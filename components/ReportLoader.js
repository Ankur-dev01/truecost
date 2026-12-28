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
      <div className="loading">
        <div className="spinner" />
        <div style={{ fontWeight: 600 }}>Researching {params.title || params.q || "this product"}…</div>
        <div className="muted small">New products take 20–40 seconds the first time; after that they load instantly.</div>
        <ul className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? "done" : i === step ? "on" : ""}>{i < step ? "✓" : i === step ? "→" : "·"} {s}</li>
          ))}
        </ul>
      </div>
    );
  }
  const d = state.data;
  if (!d || d.error) {
    return (
      <div style={{ padding: "40px 0" }}>
        <div className="err">
          <b>{d?.error || "Something went wrong."}</b>
          <div style={{ marginTop: 10 }}><button className="btn small" onClick={() => setAttempt((a) => a + 1)}>Try again</button></div>
          <div className="small" style={{ marginTop: 8 }}>
            Demo products: <a href="/report?id=macbook-air-m4" target={compact ? "_blank" : undefined}>MacBook Air M4</a> ·{" "}
            <a href="/report?id=hp-15-i5" target={compact ? "_blank" : undefined}>HP 15</a> ·{" "}
            <a href="/report?id=galaxy-s26" target={compact ? "_blank" : undefined}>Galaxy S26</a> ·{" "}
            <a href="/report?id=lg-fridge-242-3star" target={compact ? "_blank" : undefined}>LG fridge</a>
          </div>
        </div>
      </div>
    );
  }
  return <Report report={d} compact={compact} appBase={typeof window !== "undefined" ? window.location.origin : ""} />;
}
