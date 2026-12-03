import { cn } from "@/lib/utils";

export const scoreTone = (score: number) => (score >= 85 ? "good" : score >= 60 ? "warn" : "bad");
const COLOR = { good: "var(--good)", warn: "#f59e0b", bad: "var(--bad)" };

/** Circular score meter, 0–100. */
export function ScoreRing({ score, size = 132, stroke = 10, label = "SEO score" }: { score: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-ink/[.07]" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={COLOR[scoreTone(score)]} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em] tabular-nums" style={{ fontSize: size * 0.27 }}>{score}</span>
        <span className="mt-1 text-[11px] font-medium text-ink-3">out of 100</span>
      </div>
    </div>
  );
}

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const tone = scoreTone(score);
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums", tone === "good" ? "bg-good-soft text-good" : tone === "warn" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad", className)}>
      {score}
    </span>
  );
}
