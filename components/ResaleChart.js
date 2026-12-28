"use client";
const short = (v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`);

export default function ResaleChart({ price, pct, highlight = 3 }) {
  const W = 460, H = 180, P = { l: 8, r: 8, t: 22, b: 30 };
  const vals = pct.map((p) => (price * p) / 100);
  const max = price || 1;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / 5;
  const y = (v) => P.t + (1 - v / max) * (H - P.t - P.b);
  const line = vals.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const area = `${line} L${x(5)},${H - P.b} L${x(0)},${H - P.b} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Resale value by year">
      <defs>
        <linearGradient id="rg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#14b8a6" stopOpacity=".28" />
          <stop offset="1" stopColor="#14b8a6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#rg)" />
      <path d={line} fill="none" stroke="#0f766e" strokeWidth="2.5" />
      {vals.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r={i === highlight ? 5.5 : 3.5} fill={i === highlight ? "#0f766e" : "#fff"} stroke="#0f766e" strokeWidth="2" />
          {i > 0 && (
            <text x={x(i)} y={y(v) - 10} textAnchor={i === 5 ? "end" : "middle"} fontSize="11.5" fontWeight={i === highlight ? 700 : 500} fill="#15191e">
              {short(v)}
            </text>
          )}
          <text x={x(i)} y={H - 10} textAnchor={i === 0 ? "start" : i === 5 ? "end" : "middle"} fontSize="11.5" fill="#5b6470">
            {i === 0 ? "Today" : `${i} yr`}
          </text>
        </g>
      ))}
    </svg>
  );
}
