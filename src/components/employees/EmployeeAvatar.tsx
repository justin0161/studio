"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { EmployeeId } from "@/lib/employees/roster";

export type AvatarMood = "idle" | "working" | "happy";

/** Body gradient for each character: light, mid, deep. */
const SKIN: Record<EmployeeId, [string, string, string]> = {
  ivy: ["#b7fbe4", "#2fd4a3", "#058a68"],
  rex: ["#fff1b8", "#fbb829", "#b4630a"],
  juno: ["#ffd1ee", "#f45bb4", "#a3168f"],
  ollie: ["#cfe4ff", "#5c9dff", "#3a35c9"],
  mae: ["#ffe0c2", "#ff8a3d", "#d8401b"],
};

/** Each character's own silhouette (drawn in a 120 × 120 box). */
const BODY: Record<EmployeeId, string> = {
  // Ivy: a friendly dome with a soft scalloped hem
  ivy: "M60 16C84 16 98 34 98 58V90C98 96 92 98 88 94C84 90 79 90 75 95C71 100 65 100 61 95L60 94L59 95C55 100 49 100 45 95C41 90 36 90 32 94C28 98 22 96 22 90V58C22 34 36 16 60 16Z",
  // Rex: broad and steady, two big lobes
  rex: "M20 48C20 26 37 14 60 14C83 14 100 26 100 48V88C100 98 91 102 84 96C79 92 74 92 69 97C65 101 55 101 51 97C46 92 41 92 36 96C29 102 20 98 20 88Z",
  // Juno: a round, bouncy blob with a curly tail
  juno: "M58 20C82 20 98 37 98 59C98 77 88 90 73 95C81 99 92 96 98 89C99 103 84 109 71 105C64 103 60 99 55 99C37 99 22 83 22 61C22 37 36 20 58 20Z",
  // Ollie: tall and thin, with a zigzag hem
  ollie: "M60 14C80 14 92 30 92 52V94L84 100L76 94L68 100L60 94L52 100L44 94L36 100L28 94V52C28 30 40 14 60 14Z",
  // Mae: a flowing sheet that sweeps into a long tail
  mae: "M64 22C86 22 98 40 98 61C98 83 84 98 62 100C48 101 36 104 20 112C27 102 33 96 33 88C25 80 24 70 26 59C28 37 44 22 64 22Z",
};

/**
 * The AI employees, each drawn as their own character: different shapes, faces and props,
 * soft 3D shading and a little personality in how they move. `mood` changes the face:
 * "working" looks up in thought, "happy" bounces.
 */
export function EmployeeAvatar({ id, mood = "idle", className, still }: { id: EmployeeId; mood?: AvatarMood; className?: string; still?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [light, mid, deep] = SKIN[id];
  const fill = `url(#b${uid})`;
  return (
    <svg viewBox="0 0 120 120" className={cn("emp-av overflow-visible", !still && "emp-live", `emp-${mood}`, className)} aria-hidden>
      <defs>
        <radialGradient id={`b${uid}`} cx="34%" cy="24%" r="85%">
          <stop offset="0" stopColor={light} />
          <stop offset=".5" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse className="emp-shadow" cx="60" cy="113" rx="27" ry="4.2" fill="#0f172a" opacity=".14" />
      <g className="emp-bob">
        {id === "juno" && <Arm cx={99} cy={66} fill={fill} r={-25} />}
        {id === "ollie" && <Arm cx={93} cy={74} fill={fill} r={-35} />}
        <path d={BODY[id]} fill={fill} />
        {/* soft rim at the bottom and a glossy highlight on top */}
        <path d={BODY[id]} fill="none" stroke={deep} strokeOpacity=".35" strokeWidth="1.5" />
        <ellipse cx={id === "mae" ? 54 : 46} cy={id === "ollie" ? 28 : 31} rx={id === "ollie" ? 12 : 16} ry="8" fill={`url(#g${uid})`} transform={`rotate(-24 ${id === "mae" ? 54 : 46} 31)`} />
        <Face id={id} deep={deep} />
        {id === "ivy" && <Arm cx={20} cy={70} fill={fill} r={30} wave />}
      </g>
      <Extras id={id} />
    </svg>
  );
}

function Arm({ cx, cy, fill, r, wave }: { cx: number; cy: number; fill: string; r: number; wave?: boolean }) {
  return (
    <g className={wave ? "emp-wave" : undefined} style={{ transformOrigin: `${cx + 5}px ${cy + 6}px` }}>
      <ellipse cx={cx} cy={cy} rx="6.5" ry="10.5" fill={fill} transform={`rotate(${r} ${cx} ${cy})`} />
    </g>
  );
}

const INK = "#14213d";

function Eye({ x, y, rx = 7, ry = 8, p = 4.2 }: { x: number; y: number; rx?: number; ry?: number; p?: number }) {
  return (
    <g className="emp-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" />
      <g className="emp-pupil">
        <circle cx={x + 0.8} cy={y + 1} r={p} fill={INK} />
        <circle cx={x + 2.2} cy={y - 0.8} r={p * 0.38} fill="#fff" />
      </g>
    </g>
  );
}

function Blush({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <g fill="#ff5c8a" opacity=".32"><ellipse cx={x1} cy={y} rx="5.5" ry="3.2" /><ellipse cx={x2} cy={y} rx="5.5" ry="3.2" /></g>;
}

function Face({ id, deep }: { id: EmployeeId; deep: string }): ReactNode {
  switch (id) {
    case "ivy":
      return (
        <g>
          {/* headset ear cups and mic */}
          <path d="M20.5 46C19 12 101 12 99.5 46" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M28 30C36 20 50 17 60 17" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="15" y="43" width="11" height="18" rx="5" fill={INK} />
          <rect x="94" y="43" width="11" height="18" rx="5" fill={INK} />
          <rect x="97" y="47" width="5" height="10" rx="2.5" fill="#5eead4" />
          <path d="M99.5 61C99.5 73 91 77 81 76" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="79.5" cy="76" r="3.4" fill={INK} />
          <Eye x={48} y={55} />
          <Eye x={72} y={55} />
          <Blush x1={39} x2={81} y={67} />
          <path d="M52 66Q60 76 68 66Z" fill="#0b3b33" />
          <path d="M55.5 70Q60 73.5 64.5 70" fill="#ff8fa3" />
        </g>
      );
    case "rex":
      return (
        <g>
          <path d="M37 43Q45 38 53 42M67 42Q75 38 83 43" fill="none" stroke="#5a2d0c" strokeWidth="3.6" strokeLinecap="round" />
          {/* calm, smiling eyes */}
          <path d="M40 53Q46 47 52 53M68 53Q74 47 80 53" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          {/* monocle on a chain */}
          <circle cx="74" cy="52" r="9.5" fill="#fff" fillOpacity=".22" stroke="#7a4100" strokeWidth="2.2" />
          <path d="M83 55Q90 68 85 80" fill="none" stroke="#7a4100" strokeWidth="1.3" strokeDasharray="2 2" />
          <Blush x1={36} x2={84} y={64} />
          {/* the moustache */}
          <path d="M60 62C56 57 47 57 43 62C40 66 44 70 48 67C52 64 56 64 60 66.5C64 64 68 64 72 67C76 70 80 66 77 62C73 57 64 57 60 62Z" fill="#6b3510" />
          <path d="M54 72Q60 76 66 72" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* bow tie */}
          <path d="M60 85L47 79V91Z" fill="#8a1c1c" />
          <path d="M60 85L73 79V91Z" fill="#8a1c1c" />
          <rect x="56.5" y="81.5" width="7" height="7" rx="2" fill="#b42323" />
          {/* gold star pin */}
          <path d="M84 78l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#fff7d1" stroke={deep} strokeWidth="1" strokeLinejoin="round" />
        </g>
      );
    case "juno":
      return (
        <g>
          {/* heart sunglasses */}
          <Heart x={46} y={50} />
          <Heart x={72} y={50} />
          <path d="M53 53Q59 50 65 53" fill="none" stroke="#4a0a3a" strokeWidth="2.4" />
          <path d="M39 51L30 48M79 51L88 48" stroke="#4a0a3a" strokeWidth="2.4" strokeLinecap="round" />
          <Blush x1={38} x2={80} y={68} />
          {/* big grin */}
          <path d="M47 69Q60 85 73 69Z" fill="#4a0a3a" />
          <ellipse cx="60" cy="77" rx="5.5" ry="3.2" fill="#ff8fb8" />
          {/* phone */}
          <rect x="95" y="49" width="13" height="21" rx="3.5" fill="#1e1b4b" transform="rotate(12 101 59)" />
          <rect x="97" y="52" width="9" height="13" rx="1.5" fill="#f5b8ff" transform="rotate(12 101 59)" />
        </g>
      );
    case "ollie":
      return (
        <g>
          {/* cowlick */}
          <path d="M60 15C57 6 66 3 69 8C65 7.5 62.5 10 62 15Z" fill={deep} />
          <Eye x={49} y={50} rx={8.5} ry={8.5} p={4.8} />
          <Eye x={71} y={50} rx={8.5} ry={8.5} p={4.8} />
          <g fill="none" stroke={INK} strokeWidth="3.4">
            <circle cx="49" cy="50" r="11.5" />
            <circle cx="71" cy="50" r="11.5" />
            <path d="M58.6 48Q60 45.6 61.4 48" />
          </g>
          <Blush x1={40} x2={80} y={67} />
          <ellipse cx="60" cy="70" rx="3.6" ry="4.2" fill={INK} />
          {/* magnifying glass */}
          <g className="emp-scan" style={{ transformOrigin: "96px 96px" }}>
            <path d="M92 88L103 101" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
            <circle cx="86" cy="80" r="9.5" fill="#e0f2fe" fillOpacity=".7" stroke="#334155" strokeWidth="3.2" />
            <path d="M81 77Q83 73.5 87 73.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      );
    case "mae":
      return (
        <g>
          {/* beret */}
          <g transform="rotate(-12 66 24)">
            <ellipse cx="66" cy="24" rx="24" ry="8" fill="#4c1d95" />
            <ellipse cx="62" cy="21.5" rx="12" ry="3" fill="#7c3aed" opacity=".6" />
            <path d="M66 16.5L67 11" stroke="#4c1d95" strokeWidth="3.4" strokeLinecap="round" />
          </g>
          {/* a wink */}
          <path d="M45 57Q51 52 57 57" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <Eye x={75} y={56} rx={7} ry={8} />
          <path d="M80 48.5L83 45.5M82.5 51L86.5 49" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <Blush x1={44} x2={86} y={67} />
          <path d="M55 69Q65 79 76 68" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
  }
}

function Heart({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y + 12}C${x - 4} ${y + 9} ${x - 10} ${y + 5} ${x - 10} ${y}C${x - 10} ${y - 4} ${x - 6} ${y - 6} ${x - 3} ${y - 5}C${x - 1.5} ${y - 4.5} ${x} ${y - 3} ${x} ${y - 2}C${x} ${y - 3} ${x + 1.5} ${y - 4.5} ${x + 3} ${y - 5}C${x + 6} ${y - 6} ${x + 10} ${y - 4} ${x + 10} ${y}C${x + 10} ${y + 5} ${x + 4} ${y + 9} ${x} ${y + 12}Z`} fill="#4a0a3a" />
      <path d={`M${x - 6} ${y - 1}Q${x - 5} ${y - 3.5} ${x - 2.5} ${y - 3}`} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
    </g>
  );
}

/** Things floating around the character. */
function Extras({ id }: { id: EmployeeId }) {
  if (id === "juno") return (
    <g fill="#ffd43b">
      {[[14, 30, 1], [106, 22, .8], [16, 92, .7]].map(([x, y, s], i) => (
        <path key={i} className="emp-twinkle" style={{ animationDelay: `${i * 0.5}s`, transformOrigin: `${x}px ${y}px` }}
          d={`M${x} ${y - 7 * s}Q${x + 1.2 * s} ${y - 1.2 * s} ${x + 7 * s} ${y}Q${x + 1.2 * s} ${y + 1.2 * s} ${x} ${y + 7 * s}Q${x - 1.2 * s} ${y + 1.2 * s} ${x - 7 * s} ${y}Q${x - 1.2 * s} ${y - 1.2 * s} ${x} ${y - 7 * s}Z`} />
      ))}
    </g>
  );
  if (id === "mae") return (
    <g className="emp-orbit" style={{ transformOrigin: "60px 60px" }}>
      <path d="M104 30L120 37L104 44L108 37Z" fill="#fff" stroke="#d8401b" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M100 37H90" stroke="#d8401b" strokeWidth="1.6" strokeDasharray="2.5 3" strokeLinecap="round" />
    </g>
  );
  if (id === "rex") return (
    <g className="emp-twinkle" style={{ transformOrigin: "104px 26px" }} fill="#fbb829">
      {[0, 1, 2].map((i) => <path key={i} d={`M${96 + i * 8} 22l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z`} />)}
    </g>
  );
  if (id === "ivy") return (
    <g className="emp-twinkle" style={{ transformOrigin: "104px 24px" }}>
      <rect x="92" y="12" width="22" height="15" rx="7" fill="#fff" stroke="#0e9f6e" strokeWidth="1.8" />
      <circle cx="98" cy="19.5" r="1.6" fill="#0e9f6e" /><circle cx="103" cy="19.5" r="1.6" fill="#0e9f6e" /><circle cx="108" cy="19.5" r="1.6" fill="#0e9f6e" />
    </g>
  );
  return (
    <g className="emp-twinkle" style={{ transformOrigin: "16px 28px" }}>
      <path d="M8 32L14 24L18 29L24 20" fill="none" stroke="#3a35c9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 20H24V24" fill="none" stroke="#3a35c9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
