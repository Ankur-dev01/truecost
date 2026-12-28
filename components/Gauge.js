// Segmented arc: how much of the price comes back when you sell.
export default function Gauge({ value = 0, segments = 22, color = "#cfe57a" }) {
  const W = 320, H = 178, cx = W / 2, cy = 168, rOuter = 150, rInner = 104;
  const lit = Math.round((Math.max(0, Math.min(100, value)) / 100) * segments);
  const bars = [];
  for (let i = 0; i < segments; i++) {
    const a = Math.PI - (i + 0.5) * (Math.PI / segments); // left -> right
    const x1 = cx + rInner * Math.cos(a), y1 = cy - rInner * Math.sin(a);
    const x2 = cx + rOuter * Math.cos(a), y2 = cy - rOuter * Math.sin(a);
    bars.push(
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i < lit ? color : "#2a2e33"} strokeWidth="11" strokeLinecap="round" />
    );
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 320 }} role="img" aria-label={`${Math.round(value)} percent of the price comes back`}>
      {bars}
    </svg>
  );
}
