"use client";
const short = (v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`);

export default function ResaleChart({ price, pct, highlight = 3 }) {
  const W = 520, H = 210, P = { l: 4, r: 4, t: 28, b: 30 };
  const vals = pct.map((p) => (price * p) / 100);
  const max = price || 1;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / 5;
  const y = (v) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  // smooth curve
  const line = pts.reduce((d, [px, py], i) => {
    if (!i) return `M${px},${py}`;
    const [qx, qy] = pts[i - 1];
    const mx = (qx + px) / 2;
    return `${d} C${mx},${qy} ${mx},${py} ${px},${py}`;
  }, "");
  const area = `${line} L${x(5)},${H - P.b} L${x(0)},${H - P.b} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="What it is worth each year">
      <defs>
        <linearGradient id="rg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8e9bff" stopOpacity=".22" />
          <stop offset="1" stopColor="#8e9bff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={P.l} x2={W - P.r} y1={P.t + (1 - f) * (H - P.t - P.b)} y2={P.t + (1 - f) * (H - P.t - P.b)} stroke="#2a2e33" strokeDasharray="2 5" />
      ))}
      <path d={area} fill="url(#rg)" />
      <path d={line} fill="none" stroke="#8e9bff" strokeWidth="2.5" />
      <line x1={x(highlight)} x2={x(highlight)} y1={y(vals[highlight])} y2={H - P.b} stroke="#8e9bff" strokeOpacity=".5" strokeDasharray="3 4" />
      {vals.map((v, i) => (
        <g key={i}>
          {i === highlight ? (
            <>
              <circle cx={x(i)} cy={y(v)} r="10" fill="#8e9bff" fillOpacity=".18" />
              <circle cx={x(i)} cy={y(v)} r="5" fill="#edeef0" />
              <rect x={x(i) - 30 - (i === 5 ? 24 : 0)} y={y(v) - 34} width="60" height="22" rx="7" fill="#edeef0" />
              <text x={x(i) - (i === 5 ? 24 : 0)} y={y(v) - 19} textAnchor="middle" fontSize="12.5" fontWeight="650" fill="#0f1012">{short(v)}</text>
            </>
          ) : (
            i > 0 && <text x={x(i)} y={y(v) - 12} textAnchor={i === 5 ? "end" : "middle"} fontSize="12" fill="#8b9098">{short(v)}</text>
          )}
          <text x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === 5 ? "end" : "middle"} fontSize="12" fill="#5d636b">
            {i === 0 ? "Today" : `Year ${i}`}
          </text>
        </g>
      ))}
    </svg>
  );
}
