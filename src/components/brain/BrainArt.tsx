import { useId } from "react";
import { cn } from "@/lib/utils";

/** The folds of one half of the brain; the other half is the mirror image. */
const FOLDS = [
  "M31 19 C37 25 34 31 43 33",
  "M49 21 C46 29 53 34 50 41",
  "M14 41 C22 40 26 47 34 45 C40 43 44 49 51 47",
  "M24 56 C31 51 40 55 46 59",
  "M18 66 C26 63 30 70 38 67",
  "M44 82 C44 74 50 70 55 73",
];
/** Where the little sparks of thought sit (left half; mirrored too). */
const NODES: [number, number][] = [[43, 33], [34, 45], [46, 59], [38, 67], [50, 41], [55, 73]];
const LEFT = "M60 14 C50 5 34 7 30 18 C18 18 9 30 14 40 C5 48 8 62 18 66 C17 79 32 87 44 82 C50 91 60 89 60 84 Z";
const flip = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${120 - Number(x)} ${y}`);

/**
 * The business brain, drawn: two soft violet halves with folds and sparks of
 * thought that twinkle. `still` stops the motion (for small, busy places).
 */
export function BrainArt({ className, still }: { className?: string; still?: boolean }) {
  const id = useId().replace(/:/g, "");
  const fill = `bf${id}`, shine = `bs${id}`, glow = `bg${id}`;
  return (
    <svg viewBox="0 0 120 100" aria-hidden className={cn("brain-art overflow-visible", !still && "brain-live", className)}>
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5b4dc" />
          <stop offset=".5" stopColor="#b79cff" />
          <stop offset="1" stopColor="#7a5af8" />
        </linearGradient>
        <radialGradient id={shine} cx=".32" cy=".26" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={glow} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#a78bfa" stopOpacity=".55" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="brain-glow" cx="60" cy="50" rx="62" ry="52" fill={`url(#${glow})`} />
      <g className="brain-body">
        {[LEFT, flip(LEFT)].map((d) => (
          <path key={d} d={d} fill={`url(#${fill})`} stroke="#6d4fe0" strokeOpacity=".55" strokeWidth="1.6" strokeLinejoin="round" />
        ))}
        <path d="M60 15 C57 30 63 44 59 58 C57 68 61 76 60 84" fill="none" stroke="#5b3fd6" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
        {[...FOLDS, ...FOLDS.map(flip)].map((d) => (
          <path key={d} d={d} fill="none" stroke="#5b3fd6" strokeOpacity=".42" strokeWidth="2.1" strokeLinecap="round" />
        ))}
        <ellipse cx="40" cy="30" rx="26" ry="20" fill={`url(#${shine})`} />
        {[...NODES, ...NODES.map(([x, y]) => [120 - x, y] as [number, number])].map(([x, y], i) => (
          <circle key={`${x}-${y}`} className="brain-node" cx={x} cy={y} r="2.3" fill="#fff" style={{ animationDelay: `${(i * 0.37) % 2.6}s` }} />
        ))}
      </g>
    </svg>
  );
}
