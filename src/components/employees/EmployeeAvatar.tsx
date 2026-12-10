"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { EmployeeId } from "@/lib/employees/roster";

export type AvatarMood = "idle" | "working" | "happy";

/**
 * One family of characters, lit like soft clay: the same rounded ghost shape in different
 * proportions, a clean face and a single signature item each. Drawn in a 120 × 120 box.
 */
type Look = {
  /** Body colour: highlight, mid tone, shadow. */
  skin: [string, string, string];
  /** Half-width, top of the head, bottom of the hem, number of hem waves, lean in degrees. */
  w: number; top: number; bottom: number; lobes: number; tilt: number;
  blush: string;
};

const LOOK: Record<EmployeeId, Look> = {
  ivy: { skin: ["#e6fff6", "#62dcb8", "#0b7f66"], w: 32, top: 19, bottom: 100, lobes: 3, tilt: 0, blush: "#ff8fa8" },
  rex: { skin: ["#fff6dc", "#f6bd4a", "#a85d0c"], w: 36, top: 24, bottom: 99, lobes: 4, tilt: 0, blush: "#ff8a6b" },
  juno: { skin: ["#ffe8f4", "#f68cc6", "#a52578"], w: 33, top: 25, bottom: 97, lobes: 3, tilt: -6, blush: "#ff5fa2" },
  ollie: { skin: ["#e8f0ff", "#82a9ff", "#3346c4"], w: 29, top: 15, bottom: 102, lobes: 3, tilt: 0, blush: "#ff8fb1" },
  mae: { skin: ["#fff0e4", "#ff9f66", "#c9461f"], w: 32, top: 23, bottom: 99, lobes: 3, tilt: 6, blush: "#ff6f6f" },
};

const INK = "#1a1430";

/** A rounded ghost: a dome on soft sides with a gently waved hem. */
function ghost({ w, top, bottom, lobes }: Look) {
  const l = 60 - w, r = 60 + w, hy = top + w, flare = 4, base = bottom - 7;
  const L = l - flare, R = r + flare, lw = (R - L) / lobes;
  let d = `M${l} ${hy}A${w} ${w} 0 0 1 ${r} ${hy}C${r} ${hy + 18} ${R} ${base - 18} ${R} ${base}`;
  for (let i = 0; i < lobes; i++) {
    const x0 = R - i * lw, x1 = x0 - lw;
    d += `C${x0 - lw * 0.12} ${base + 6.5} ${x1 + lw * 0.12} ${base + 6.5} ${x1} ${base}`;
  }
  return d + `C${L} ${base - 18} ${l} ${hy + 18} ${l} ${hy}Z`;
}

export function EmployeeAvatar({ id, mood = "idle", className, still }: { id: EmployeeId; mood?: AvatarMood; className?: string; still?: boolean }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const look = LOOK[id];
  const [light, mid, deep] = look.skin;
  const d = ghost(look);
  const hy = look.top + look.w; // eye line
  const ref = (k: string) => `url(#${k}${u})`;
  return (
    <svg viewBox="0 0 120 120" className={cn("emp-av overflow-visible", !still && "emp-live", `emp-${mood}`, className)} aria-hidden>
      <defs>
        <radialGradient id={`s${u}`} cx="36%" cy="22%" r="90%">
          <stop offset="0" stopColor={light} />
          <stop offset=".45" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
        <radialGradient id={`e${u}`} cx="40%" cy="30%" r="75%">
          <stop offset="0" stopColor="#3b3160" />
          <stop offset="1" stopColor={INK} />
        </radialGradient>
        <linearGradient id={`k${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4560" />
          <stop offset="1" stopColor="#15121f" />
        </linearGradient>
        <clipPath id={`c${u}`}><path d={d} /></clipPath>
        <filter id={`b${u}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`h${u}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <filter id={`r${u}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2" /></filter>
      </defs>

      <ellipse className="emp-shadow" cx="60" cy="109" rx={look.w * 0.85} ry="4.5" fill="#0b0820" opacity=".2" filter={ref("h")} />

      <g className="emp-bob">
        <g transform={look.tilt ? `rotate(${look.tilt} 60 100)` : undefined}>
          <Behind id={id} look={look} ref_={ref} />
          {/* body, lit from the top left */}
          <path d={d} fill={ref("s")} />
          <g clipPath={ref("c")}>
            {/* core shadow on the far side and a little light bounced up from the ground */}
            <ellipse cx={60 + look.w * 0.75} cy={look.bottom - 10} rx={look.w * 0.95} ry="26" fill={deep} opacity=".55" filter={ref("b")} />
            <ellipse cx={60 - look.w * 0.5} cy={look.bottom + 2} rx={look.w * 0.7} ry="9" fill={light} opacity=".55" filter={ref("b")} />
            {/* soft glossy highlight and a crisp rim of light */}
            <ellipse cx={60 - look.w * 0.42} cy={look.top + 13} rx={look.w * 0.42} ry="8" fill="#fff" opacity=".85" filter={ref("h")} transform={`rotate(-28 ${60 - look.w * 0.42} ${look.top + 13})`} />
            <path d={d} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" filter={ref("r")} transform="translate(1.2 1.6)" />
          </g>
          <Face id={id} hy={hy} look={look} ref_={ref} />
          <Front id={id} look={look} hy={hy} ref_={ref} />
        </g>
      </g>
    </svg>
  );
}

type Ref = (k: string) => string;

function Eye({ x, y, fill, big }: { x: number; y: number; fill: string; big?: boolean }) {
  const rx = big ? 5.2 : 4.5, ry = big ? 7 : 6.2;
  return (
    <g className="emp-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
      <g className="emp-pupil">
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill} />
        <ellipse cx={x - rx * 0.3} cy={y - ry * 0.38} rx={rx * 0.38} ry={ry * 0.32} fill="#fff" />
        <circle cx={x + rx * 0.38} cy={y + ry * 0.42} r={big ? 1.2 : 0.9} fill="#fff" opacity=".75" />
      </g>
    </g>
  );
}

/** A closed, smiling eye. */
const Shut = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x - 5} ${y + 1.5}Q${x} ${y - 4.5} ${x + 5} ${y + 1.5}`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
);

function Face({ id, hy, look, ref_ }: { id: EmployeeId; hy: number; look: Look; ref_: Ref }): ReactNode {
  const ey = hy + 1, g = 11, m = ey + 11.5;
  const blush = (
    <g fill={look.blush} opacity=".45" filter={ref_("h")}>
      <ellipse cx={60 - g - 7} cy={ey + 9} rx="5" ry="3" />
      <ellipse cx={60 + g + 7} cy={ey + 9} rx="5" ry="3" />
    </g>
  );
  const smile = <path d={`M${56} ${m}Q60 ${m + 4} ${64} ${m}`} fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />;
  switch (id) {
    case "ivy":
      return <g>{blush}<Eye x={60 - g} y={ey} fill={ref_("e")} /><Eye x={60 + g} y={ey} fill={ref_("e")} />{smile}</g>;
    case "rex":
      // calm, content eyes and a gentle smile
      return (
        <g>{blush}<Shut x={60 - g - 1} y={ey} /><Shut x={60 + g + 1} y={ey} />
          <path d={`M${55} ${m - 0.5}Q60 ${m + 4.5} ${65} ${m - 0.5}`} fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );
    case "juno":
      // big sparkly eyes and an open smile
      return (
        <g>{blush}<Eye x={60 - g} y={ey} fill={ref_("e")} big /><Eye x={60 + g} y={ey} fill={ref_("e")} big />
          <path d={`M${53.5} ${m - 1.5}Q60 ${m - 0.5} ${66.5} ${m - 1.5}Q66 ${m + 7.5} 60 ${m + 7.5}Q54 ${m + 7.5} ${53.5} ${m - 1.5}Z`} fill={INK} />
          <path d={`M${56.5} ${m + 4.6}Q60 ${m + 2.4} ${63.5} ${m + 4.6}Q62 ${m + 7} 60 ${m + 7}Q58 ${m + 7} ${56.5} ${m + 4.6}Z`} fill="#ff7fae" />
        </g>
      );
    case "ollie":
      return (
        <g>{blush}<Eye x={60 - g} y={ey} fill={ref_("e")} /><Eye x={60 + g} y={ey} fill={ref_("e")} />
          <ellipse cx="60" cy={m + 1.4} rx="2.6" ry="3" fill={INK} />
        </g>
      );
    case "mae":
      // a confident wink
      return (
        <g>{blush}<Shut x={60 - g} y={ey} /><Eye x={60 + g} y={ey} fill={ref_("e")} />
          <path d={`M${55} ${m}Q60.5 ${m + 4.5} ${65.5} ${m - 1.5}`} fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );
  }
}

/** Anything that sits behind the body. */
function Behind({ id, look }: { id: EmployeeId; look: Look; ref_: Ref }): ReactNode {
  if (id === "ollie") {
    // a little curl of hair
    const t = look.top;
    return <path d={`M58 ${t + 3}C55 ${t - 6} 64 ${t - 9} 67 ${t - 4}C63 ${t - 5} 61 ${t - 2} 62 ${t + 3}Z`} fill={look.skin[1]} />;
  }
  return null;
}

/** The one thing each of them is known for. */
function Front({ id, look, hy, ref_ }: { id: EmployeeId; look: Look; hy: number; ref_: Ref }): ReactNode {
  const { w, top } = look;
  switch (id) {
    case "ivy": {
      // a slim headset with a microphone
      const l = 60 - w, r = 60 + w;
      return (
        <g>
          <path d={`M${l - 1.5} ${hy + 2}A${w + 1.5} ${w + 1.5} 0 0 1 ${r + 1.5} ${hy + 2}`} fill="none" stroke={ref_("k")} strokeWidth="3" strokeLinecap="round" />
          <rect x={l - 5.5} y={hy - 3} width="8" height="14" rx="4" fill={ref_("k")} />
          <rect x={r - 2.5} y={hy - 3} width="8" height="14" rx="4" fill={ref_("k")} />
          <rect x={r - 0.5} y={hy - 0.5} width="3" height="8" rx="1.5" fill="#7cf5cf" />
          <path d={`M${r + 1} ${hy + 10}C${r + 1} ${hy + 18} ${r - 8} ${hy + 19} ${70} ${hy + 15}`} fill="none" stroke="#2c2840" strokeWidth="2" strokeLinecap="round" />
          <circle cx="69" cy={hy + 15} r="2.6" fill={ref_("k")} />
        </g>
      );
    }
    case "rex": {
      // a burgundy bow tie
      const y = hy + 24;
      return (
        <g>
          <defs>
            <linearGradient id="rexTie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4455a" /><stop offset="1" stopColor="#7a1630" /></linearGradient>
          </defs>
          <path d={`M60 ${y}C55 ${y - 6} 47 ${y - 8} 46 ${y - 3}V${y + 3}C47 ${y + 8} 55 ${y + 6} 60 ${y}Z`} fill="url(#rexTie)" />
          <path d={`M60 ${y}C65 ${y - 6} 73 ${y - 8} 74 ${y - 3}V${y + 3}C73 ${y + 8} 65 ${y + 6} 60 ${y}Z`} fill="url(#rexTie)" />
          <rect x="56.5" y={y - 4} width="7" height="8" rx="3" fill="#a3223b" />
          <path d={`M49 ${y - 3}Q52 ${y - 5} 55 ${y - 3}`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    }
    case "juno": {
      // tinted sunglasses pushed up on her head
      const y = top + 8;
      return (
        <g transform={`rotate(-6 60 ${y})`}>
          <defs>
            <linearGradient id="junoLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b2a6e" /><stop offset="1" stopColor="#1c0f26" /></linearGradient>
          </defs>
          <path d={`M44 ${y - 1}Q60 ${y - 5} 76 ${y - 1}`} fill="none" stroke="#2a1830" strokeWidth="2" strokeLinecap="round" />
          {[49.5, 70.5].map((x) => (
            <g key={x}>
              <rect x={x - 8} y={y - 4.5} width="16" height="11" rx="5.5" fill="url(#junoLens)" stroke="#2a1830" strokeWidth="1.4" />
              <path d={`M${x - 4.5} ${y + 2}L${x - 0.5} ${y - 2.5}`} stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    }
    case "ollie": {
      // round glasses
      const y = hy + 1;
      return (
        <g fill="none" stroke="#24203a" strokeWidth="1.9">
          <circle cx="49" cy={y} r="8.6" fill="#fff" fillOpacity=".16" />
          <circle cx="71" cy={y} r="8.6" fill="#fff" fillOpacity=".16" />
          <path d={`M57.6 ${y - 1}Q60 ${y - 3} 62.4 ${y - 1}M40.4 ${y - 1.5}L33 ${y - 3}M79.6 ${y - 1.5}L87 ${y - 3}`} strokeLinecap="round" />
          <path d={`M44 ${y - 4}L47.5 ${y - 7}M66 ${y - 4}L69.5 ${y - 7}`} stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );
    }
    case "mae": {
      // a tilted beret
      const y = top + 2;
      return (
        <g transform={`rotate(14 64 ${y})`}>
          <defs>
            <radialGradient id="maeBeret" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#8b5cf6" /><stop offset="1" stopColor="#3b1782" /></radialGradient>
          </defs>
          <path d={`M66 ${y - 7}L67 ${y - 11}`} stroke="#3b1782" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="64" cy={y} rx="21" ry="8" fill="url(#maeBeret)" />
          <ellipse cx="58" cy={y - 3} rx="9" ry="2.4" fill="#fff" opacity=".28" />
        </g>
      );
    }
  }
}
