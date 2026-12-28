import ReportLoader from "../../components/ReportLoader";
import { BRAND } from "../../lib/brand";

// Compact report shown inside the browser extension's side panel.
export default async function EmbedPage({ searchParams }) {
  const p = await searchParams;
  const params = { id: p.id || "", q: p.q || "", title: p.title || "", price: p.price || "", url: p.url || "" };
  return (
    <main style={{ padding: "0 14px", background: "var(--bg)", minHeight: "100vh" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 0 4px", fontWeight: 800 }}>
        <span className="logo-mark" style={{ width: 22, height: 22, fontSize: 12 }}>₹</span>{BRAND}
      </div>
      <ReportLoader params={params} compact />
    </main>
  );
}
