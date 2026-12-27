import { useId } from "react";
import { cn } from "@/lib/utils";
import { COLORS, type CustomLook } from "@/lib/employees/custom";

/**
 * An employee the owner made, drawn live from their look: a soft ghost in their colour, with
 * their accessory and expression. It blinks and floats like the 3D team (CSS only; people who
 * prefer reduced motion see it still). Like the rest of the team they wear a cap in their colour
 * with their first letter on it, unless the owner picked a different hat.
 */
const HATS = new Set<CustomLook["accessory"]>(["hardhat", "beanie", "beret", "chef"]);

export function CustomGhost({ look, name, className, still, title }: { look: CustomLook; name?: string; className?: string; still?: boolean; title?: string }) {
  const uid = useId().replace(/:/g, "");
  const c = COLORS[look.color];
  const wink = look.expression === "cheeky";
  const ink = "#1f2937";
  const capped = !HATS.has(look.accessory);
  const letter = (name ?? "").trim().charAt(0).toUpperCase();
  return (
    <span className={cn("relative inline-block", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <svg viewBox="0 0 200 200" className={cn("size-full overflow-visible", !still && "cg-float")}>
        <defs>
          <radialGradient id={`b${uid}`} cx="38%" cy="28%" r="80%">
            <stop offset="0%" stopColor={c.sheen} />
            <stop offset="45%" stopColor={c.body} />
            <stop offset="100%" stopColor={c.from} />
          </radialGradient>
          <radialGradient id={`s${uid}`} cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#0f172a" stopOpacity=".22" /><stop offset="100%" stopColor="#0f172a" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx="100" cy="186" rx="52" ry="9" fill={`url(#s${uid})`} />
        {/* arms */}
        <ellipse cx="38" cy="122" rx="13" ry="19" transform="rotate(30 38 122)" fill={c.body} stroke={c.line} strokeWidth="5" />
        <ellipse cx="162" cy="118" rx="13" ry="19" transform="rotate(-36 162 118)" fill={c.body} stroke={c.line} strokeWidth="5" />
        {/* body */}
        <path d="M42 102C42 52 70 24 100 24s58 28 58 78v58c-7 13-17 12-23 4-7 11-18 11-24 2-6 10-18 10-24 0-6 9-17 9-24-2-6 8-16 9-21-4z"
          fill={`url(#b${uid})`} stroke={c.line} strokeWidth="5" strokeLinejoin="round" />
        <ellipse cx="78" cy="52" rx="15" ry="9" transform="rotate(-24 78 52)" fill="#fff" opacity=".55" />
        {/* cheeks */}
        <ellipse cx="66" cy="114" rx="11" ry="6" fill="#c8785a" opacity=".16" />
        <ellipse cx="134" cy="114" rx="11" ry="6" fill="#c8785a" opacity=".16" />
        {/* brows (under the cap's peak when they wear one) */}
        {!capped && (<>
          <path d="M66 68q12-8 24-2" fill="none" stroke={c.iris} strokeWidth="5" strokeLinecap="round" />
          <path d={wink ? "M110 64q12-4 24 4" : "M110 66q12-6 24 2"} fill="none" stroke={c.iris} strokeWidth="5" strokeLinecap="round" />
        </>)}
        {/* eyes */}
        <g className={still ? undefined : "cg-blink"}>
          <Eye x={80} c={c} />
          {wink ? <path d="M108 94q12 9 24 0" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" /> : <Eye x={120} c={c} />}
        </g>
        {/* mouth */}
        {look.expression === "happy" && (<>
          <path d="M84 122q16 22 32 0z" fill="#3b1220" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M91 130q9 8 18 0q-9-5-18 0z" fill="#ff6f91" />
        </>)}
        {look.expression === "calm" && <path d="M88 124q12 9 24 0" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />}
        {wink && <path d="M86 124q16 10 30-4" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />}
        {look.accessory !== "cap" && <Accessory id={look.accessory} c={c} />}
        {capped && (
          <g>
            <path d="M45 66Q44 16 100 15t55 51z" fill={c.line} />
            <path d="M100 15q-14 22-15 50M100 15q14 22 15 50" fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="2" />
            <ellipse cx="84" cy="30" rx="22" ry="8" transform="rotate(-18 84 30)" fill="#fff" opacity=".16" />
            <path d="M38 66q62-14 124 0q-4 10-62 9t-62-9z" fill={c.line} />
            <path d="M38 66q62-14 124 0q-4 10-62 9t-62-9z" fill="#000" opacity=".18" />
            <circle cx="100" cy="15" r="4" fill={c.line} />
            <circle cx="100" cy="42" r="14" fill="#fff" />
            {letter && <text x="100" y="48.5" textAnchor="middle" fontSize="18" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" fill={c.line}>{letter}</text>}
          </g>
        )}
      </svg>
    </span>
  );
}

function Eye({ x, c }: { x: number; c: { iris: string } }) {
  return (
    <g>
      <ellipse cx={x} cy="92" rx="14" ry="16" fill="#fff" stroke="#1f2937" strokeOpacity=".15" strokeWidth="1.5" />
      <circle cx={x + 1.5} cy="94" r="9" fill={c.iris} />
      <circle cx={x + 2} cy="95" r="4.5" fill="#0b1220" />
      <circle cx={x - 2} cy="90" r="3" fill="#fff" />
    </g>
  );
}

function Accessory({ id, c }: { id: CustomLook["accessory"]; c: { line: string; iris: string } }) {
  const ink = "#1f2937";
  switch (id) {
    case "glasses":
      return (<g fill="none" stroke={ink} strokeWidth="5"><circle cx="80" cy="93" r="20" /><circle cx="120" cy="93" r="20" /><path d="M60 90l-14-4M140 90l14-4" strokeLinecap="round" /><path d="M97 89q3-3 6 0" /></g>);
    case "sunglasses":
      return (<g><path d="M58 82h40v14q-2 16-20 16t-20-16z M102 82h40v14q-2 16-20 16t-20-16z" fill="#111827" stroke={ink} strokeWidth="3" /><path d="M97 86h6M58 84l-12-4M142 84l12-4" stroke={ink} strokeWidth="4" strokeLinecap="round" /><path d="M66 88l10 0" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" /></g>);
    case "cap":
      return (<g><path d="M52 52q8-34 48-34t48 34q-48-10-96 0z" fill={c.line} stroke={ink} strokeOpacity=".3" strokeWidth="2" /><path d="M118 50q34-6 52 8q-26 4-52-2z" fill={c.line} stroke={ink} strokeOpacity=".3" strokeWidth="2" /><circle cx="100" cy="20" r="4" fill={c.iris} /></g>);
    case "hardhat":
      return (<g><path d="M50 54q4-38 50-38t50 38z" fill="#facc15" stroke="#a16207" strokeWidth="3" /><rect x="38" y="50" width="124" height="10" rx="5" fill="#eab308" stroke="#a16207" strokeWidth="3" /><path d="M100 18v32" stroke="#a16207" strokeWidth="4" /></g>);
    case "beanie":
      return (<g><path d="M52 56q2-40 48-40t48 40z" fill={c.line} /><rect x="48" y="48" width="104" height="16" rx="8" fill={c.iris} /><path d="M60 50v12M72 50v12M84 50v12M96 50v12M108 50v12M120 50v12M132 50v12M144 50v12" stroke="#fff" strokeOpacity=".18" strokeWidth="3" /><circle cx="100" cy="14" r="10" fill={c.iris} /></g>);
    case "headset":
      return (<g fill="none" stroke={ink} strokeLinecap="round"><path d="M44 96q-2-74 56-74t56 74" strokeWidth="7" /><rect x="34" y="86" width="16" height="28" rx="7" fill={ink} /><rect x="150" y="86" width="16" height="28" rx="7" fill={ink} /><path d="M44 112q4 24 34 20" strokeWidth="4" /><circle cx="80" cy="132" r="5" fill={ink} /></g>);
    case "bowtie":
      return (<g transform="translate(0 4)"><path d="M100 150l-24-12v24zM100 150l24-12v24z" fill={c.line} stroke={ink} strokeOpacity=".35" strokeWidth="2" strokeLinejoin="round" /><rect x="94" y="144" width="12" height="12" rx="4" fill={c.iris} /></g>);
    case "beret":
      return (<g><ellipse cx="108" cy="34" rx="50" ry="17" transform="rotate(-10 108 34)" fill="#1f2937" /><ellipse cx="102" cy="30" rx="22" ry="6" transform="rotate(-10 102 30)" fill="#fff" opacity=".08" /><path d="M110 18q2-8 6-9" stroke="#1f2937" strokeWidth="5" strokeLinecap="round" /></g>);
    case "chef":
      return (<g fill="#ffffff" stroke="#cbd5e1" strokeWidth="3"><circle cx="78" cy="22" r="16" /><circle cx="100" cy="14" r="18" /><circle cx="122" cy="22" r="16" /><rect x="66" y="22" width="68" height="28" rx="6" /><path d="M70 42h60" stroke="#e2e8f0" /></g>);
    default:
      return null;
  }
}
