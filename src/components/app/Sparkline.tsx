/** A tiny server-rendered trend line. `points` are daily counts, oldest first. */
export function Sparkline({ points, className, id }: { points: number[]; className?: string; id: string }) {
  const w = 120, h = 36, pad = 2;
  const max = Math.max(1, ...points);
  const step = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0;
  const xy = points.map((v, i) => [pad + i * step, h - pad - (v / max) * (h - pad * 2)] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${(w - pad).toFixed(1)} ${h} L${pad} ${h} Z`;
  const flat = points.every((v) => v === 0);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7268cd" stopOpacity={flat ? 0 : 0.22} />
          <stop offset="1" stopColor="#7268cd" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path d={line} fill="none" stroke={flat ? "#d7d7e0" : "#5a48e0"} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray={flat ? "3 4" : undefined} />
    </svg>
  );
}
