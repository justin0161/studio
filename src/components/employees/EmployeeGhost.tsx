import { GHOST_PATH } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Employee } from "@/lib/employees/roster";

const FIT = "scale(0.0333333) translate(-277 -22)";
// Eye centres in the 32-unit box, shared with Caspa.
const EYES = [{ x: 20.5, y: 11.7, rx: 1.55, ry: 2 }, { x: 26.2, y: 11, rx: 1.45, ry: 1.9 }];

/**
 * One of the AI employees: Caspa's shape in their own colours, with the thing that makes them them
 * (Ivy's headset, Rex's bow tie, Juno's sunglasses, Ollie's glasses, Mae's beret). Floats and blinks
 * with the same CSS as the logo; `busy` makes them look up, thinking.
 */
export function EmployeeGhost({ employee, busy, className }: { employee: Employee; busy?: boolean; className?: string }) {
  const c = employee.colors;
  const look = busy ? "translate(-0.5px,-0.8px)" : undefined;
  const eyes = employee.accessory !== "shades";
  return (
    <svg viewBox="0 0 32 32" className={cn("caspa-ghost overflow-visible", className)} aria-hidden>
      <g className="gh-float">
        <g className="gh-body">
          {employee.accessory === "headset" && <path d="M15.6 12.4C15.2 3.6 30.6 2 30.9 10.6" fill="none" stroke="#1f2937" strokeWidth="1.15" strokeLinecap="round" />}
          <path transform={FIT} d={GHOST_PATH} fill={c.body} stroke={c.rim} strokeWidth="52" strokeLinejoin="round" strokeLinecap="round" />
          {/* rosy cheeks */}
          <ellipse cx="18.4" cy="14.6" rx="1.3" ry=".75" fill={c.rim} opacity=".18" />
          <ellipse cx="28.6" cy="13.9" rx="1.1" ry=".7" fill={c.rim} opacity=".18" />
          {eyes && (
            <g style={{ transform: look, transition: "transform .2s ease-out" }}>
              <g className="gh-eyes" fill={c.face}>
                {EYES.map((e) => <ellipse key={e.x} cx={e.x} cy={e.y} rx={e.rx} ry={e.ry} />)}
                {EYES.map((e) => <circle key={`s${e.x}`} cx={e.x + 0.45} cy={e.y - 0.6} r=".42" fill="#fff" />)}
              </g>
            </g>
          )}
          <path d={busy ? "M22.4 15.6Q23.9 15.9 25.3 15.2" : "M21.9 15.2Q24 17 25.9 14.6"} fill="none" stroke={c.face} strokeWidth=".95" strokeLinecap="round" />
          <Accessory employee={employee} />
        </g>
      </g>
    </svg>
  );
}

function Accessory({ employee }: { employee: Employee }) {
  const c = employee.colors;
  switch (employee.accessory) {
    case "headset":
      return (
        <g>
          <rect x="29.4" y="8.6" width="3" height="4.6" rx="1.3" fill="#1f2937" />
          <rect x="30.1" y="9.4" width="1.6" height="3" rx=".7" fill={c.from} />
          <path d="M30.6 13.2C30.6 16.4 29.2 17.6 26.9 17.6" fill="none" stroke="#1f2937" strokeWidth=".7" strokeLinecap="round" />
          <circle cx="26.6" cy="17.6" r=".85" fill="#1f2937" />
        </g>
      );
    case "bowtie":
      return (
        <g transform="translate(23.4 20.2) rotate(-8)">
          <path d="M0 0L-3.4 -1.9L-3.4 1.9Z" fill={c.rim} stroke={c.face} strokeWidth=".35" strokeLinejoin="round" />
          <path d="M0 0L3.4 -1.9L3.4 1.9Z" fill={c.rim} stroke={c.face} strokeWidth=".35" strokeLinejoin="round" />
          <rect x="-.9" y="-.95" width="1.8" height="1.9" rx=".5" fill={c.face} />
        </g>
      );
    case "shades":
      return (
        <g>
          <path d="M17.6 10.4Q20.6 9.3 23.3 10.3L22.9 13.1Q20.4 14.5 18.2 13.2Z" fill="#111827" />
          <path d="M24.3 9.9Q26.7 9 29.2 9.6L28.9 12.2Q26.8 13.6 24.7 12.5Z" fill="#111827" />
          <path d="M23.3 10.4Q23.8 10 24.3 10" fill="none" stroke="#111827" strokeWidth=".55" />
          <path d="M18.6 10.8L20 10.4M24.9 10.3L26.1 10" stroke="#fff" strokeWidth=".45" strokeLinecap="round" opacity=".7" />
          <path d="M17.6 10.4L15.4 10.9" stroke="#111827" strokeWidth=".55" strokeLinecap="round" />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" stroke={c.face} strokeWidth=".6">
          <circle cx="20.5" cy="11.7" r="2.75" fill="#fff" fillOpacity=".25" />
          <circle cx="26.3" cy="11" r="2.6" fill="#fff" fillOpacity=".25" />
          <path d="M23.25 11.3Q23.4 10.7 23.7 11.1" />
          <path d="M17.8 11.9L15.6 12.6" strokeLinecap="round" />
        </g>
      );
    case "beret":
      return (
        <g transform="rotate(-10 21 4.6)">
          <ellipse cx="21" cy="4.6" rx="6.6" ry="2.3" fill={c.rim} />
          <ellipse cx="21" cy="5.7" rx="5.9" ry=".8" fill={c.face} opacity=".55" />
          <path d="M21 2.3L21.2 0.9" stroke={c.face} strokeWidth=".8" strokeLinecap="round" />
        </g>
      );
  }
}
