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
    <form className="search" onSubmit={go}>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="Paste an Amazon / Flipkart link, or type a product name"
        aria-label="Product link or name"
      />
      <button className="btn" type="submit">Show real cost</button>
    </form>
  );
}
