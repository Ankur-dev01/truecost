"use client";
import { useState } from "react";

export default function SearchBox() {
  const [v, setV] = useState("");
  const go = (e) => {
    e.preventDefault();
    if (!v.trim()) return;
    window.location.href = `/report?q=${encodeURIComponent(v.trim())}`;
  };
  return (
    <form className="search" onSubmit={go} role="search">
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="Paste a store link, or type a model like Galaxy S25 256GB"
        aria-label="Product link or model name"
      />
      <button className="btn" type="submit">Show real cost</button>
    </form>
  );
}
