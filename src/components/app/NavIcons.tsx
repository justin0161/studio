import type { ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * The menu's own icons. Each has an outline plus a soft filled layer (class "d"), drawn on a
 * 24px grid with rounded ends. The filled layer is faint normally and stronger on the open page
 * (see .nav-ic in globals.css). Same props as the lucide icons they replace.
 */
type P = SVGProps<SVGSVGElement> & { strokeWidth?: number | string };

function Ic({ className, strokeWidth = 1.75, children, ...rest }: P & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden className={cn("nav-ic shrink-0", className)} {...rest}>
      {children}
    </svg>
  );
}

export const DashboardIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="3.5" y="3.5" width="7.5" height="9.5" rx="2.2" />
    <rect x="3.5" y="3.5" width="7.5" height="9.5" rx="2.2" />
    <rect x="13" y="3.5" width="7.5" height="5.5" rx="2.2" />
    <rect x="13" y="11" width="7.5" height="9.5" rx="2.2" />
    <rect x="3.5" y="15" width="7.5" height="5.5" rx="2.2" />
  </Ic>
);

export const EditIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M5 4.5h8l4 4V12l-6.5 6.5-1 2.5H5a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 5 4.5Z" />
    <path d="M17 9.5V8.5l-4-4H5A1.5 1.5 0 0 0 3.5 6v13.5A1.5 1.5 0 0 0 5 21h3.5" />
    <path d="M13 4.5v3a1 1 0 0 0 1 1h3" />
    <path d="m19.6 12.4 1 1a1.5 1.5 0 0 1 0 2.1L15 21.1l-3 .7.7-3 5.6-5.6a1.5 1.5 0 0 1 2.1 0Z" />
  </Ic>
);

export const MediaIc = (p: P) => (
  <Ic {...p}>
    <path d="M7 4.5h11A2.5 2.5 0 0 1 20.5 7v9" />
    <rect className="d" x="3.5" y="7.5" width="14" height="12" rx="2.5" />
    <rect x="3.5" y="7.5" width="14" height="12" rx="2.5" />
    <circle cx="13.3" cy="11.3" r="1.3" />
    <path d="m4 18 4.2-4.2a1.5 1.5 0 0 1 2.1 0L15 18.5" />
  </Ic>
);

export const GlobeIc = (p: P) => (
  <Ic {...p}>
    <circle className="d" cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17" />
    <path d="M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5s1.1-6.1 3.4-8.5Z" />
  </Ic>
);

export const ThemesIc = (p: P) => (
  <Ic {...p}>
    <rect x="3.5" y="4" width="17" height="16" rx="2.8" />
    <path d="M3.5 8.5h17" />
    <rect className="d" x="6.5" y="11.5" width="5" height="5.5" rx="1.2" />
    <rect x="6.5" y="11.5" width="5" height="5.5" rx="1.2" />
    <path d="M14.5 12h3M14.5 15h3M14.5 17h1.5" />
    <path d="M6.5 6.25h.01M8.75 6.25h.01" strokeWidth={2.4} />
  </Ic>
);

export const InboxIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M3.5 13.5h4.6l1.4 2.5h5l1.4-2.5h4.6V18a2.5 2.5 0 0 1-2.5 2.5h-12A2.5 2.5 0 0 1 3.5 18Z" />
    <path d="M3.5 13.5 6 5.9A2 2 0 0 1 7.9 4.5h8.2a2 2 0 0 1 1.9 1.4l2.5 7.6V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18Z" />
    <path d="M3.5 13.5h4.6l1.4 2.5h5l1.4-2.5h4.6" />
  </Ic>
);

export const ChartIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="15.5" y="5" width="4.5" height="15" rx="1.4" />
    <rect x="15.5" y="5" width="4.5" height="15" rx="1.4" />
    <rect x="9.75" y="10" width="4.5" height="10" rx="1.4" />
    <rect x="4" y="14" width="4.5" height="6" rx="1.4" />
  </Ic>
);

export const BlogIc = (p: P) => (
  <Ic {...p}>
    <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
    <rect className="d" x="7" y="6.5" width="10" height="5" rx="1.2" />
    <rect x="7" y="6.5" width="10" height="5" rx="1.2" />
    <path d="M7 14.5h10M7 17.5h6" />
  </Ic>
);

export const FlowIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="3.5" y="3.5" width="7" height="6" rx="1.8" />
    <rect x="3.5" y="3.5" width="7" height="6" rx="1.8" />
    <rect x="13.5" y="14.5" width="7" height="6" rx="1.8" />
    <path d="M7 9.5v3.5a2 2 0 0 0 2 2h4.5" />
    <circle cx="17" cy="6.5" r="2.5" />
    <path d="M10.5 6.5h4" />
  </Ic>
);

/** Two friendly ghosts: the team. */
export const TeamIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M5 20.5v-8a4.5 4.5 0 0 1 9 0v8l-1.5-1.2-1.5 1.2-1.5-1.2-1.5 1.2-1.5-1.2Z" />
    <path d="M5 20.5v-8a4.5 4.5 0 0 1 9 0v8l-1.5-1.2-1.5 1.2-1.5-1.2-1.5 1.2-1.5-1.2Z" />
    <path d="M14.6 6.3A4.5 4.5 0 0 1 20 10.7v7.8l-1.5-1.2-1.5 1.2" />
    <path d="M8 12.5h.01M11 12.5h.01" strokeWidth={2.4} />
  </Ic>
);

export const SitesIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="3.5" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" />
    <path d="M16.75 13.5v6.5M13.5 16.75H20" />
  </Ic>
);

export const NotesIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M14.5 20.5v-4a2 2 0 0 1 2-2h4" />
    <path d="M20.5 14.5V6A2.5 2.5 0 0 0 18 3.5H6A2.5 2.5 0 0 0 3.5 6v12A2.5 2.5 0 0 0 6 20.5h8.5l6-6Z" />
    <path d="M14.5 20.5v-4a2 2 0 0 1 2-2h4" />
    <path d="M7.5 8.5h9M7.5 12h5" />
  </Ic>
);

export const SettingsIc = (p: P) => (
  <Ic {...p}>
    <path d="M4 7h9M18 7h2M4 17h2M11 17h9" />
    <circle className="d" cx="15.5" cy="7" r="2.5" />
    <circle cx="15.5" cy="7" r="2.5" />
    <circle className="d" cx="8.5" cy="17" r="2.5" />
    <circle cx="8.5" cy="17" r="2.5" />
  </Ic>
);

export const AccountIc = (p: P) => (
  <Ic {...p}>
    <circle className="d" cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="10" r="3" />
    <path d="M6.6 18.4a6 6 0 0 1 10.8 0" />
  </Ic>
);

export const CrownIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="m4 8 4 3.5L12 5l4 6.5L20 8l-1.6 9.5H5.6Z" />
    <path d="m4 8 4 3.5L12 5l4 6.5L20 8l-1.6 9.5H5.6Z" />
    <path d="M6 20.5h12" />
  </Ic>
);

export const GhostIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5l-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6-2.1-1.6Z" />
    <path d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5l-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6-2.1-1.6Z" />
    <path d="M9.5 10.5h.01M14.5 10.5h.01" strokeWidth={2.6} />
  </Ic>
);

export const LearnIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="m12 4.5 9 4.5-9 4.5L3 9Z" />
    <path d="m12 4.5 9 4.5-9 4.5L3 9Z" />
    <path d="M7 11.5V16c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.5" />
    <path d="M21 9v5" />
  </Ic>
);

export const ShieldIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M12 3.5 19.5 6v5.5c0 4.4-3.1 7.8-7.5 9-4.4-1.2-7.5-4.6-7.5-9V6Z" />
    <path d="M12 3.5 19.5 6v5.5c0 4.4-3.1 7.8-7.5 9-4.4-1.2-7.5-4.6-7.5-9V6Z" />
    <path d="m9 12 2 2 4-4" />
  </Ic>
);

export const PlusIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="3.5" y="3.5" width="17" height="17" rx="5" />
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <path d="M12 8.5v7M8.5 12h7" />
  </Ic>
);

export const HomeIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M4 10.2 12 4l8 6.2V18a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 18Z" />
    <path d="M4 10.2 12 4l8 6.2V18a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 18Z" />
    <path d="M9.5 20.5v-5a2.5 2.5 0 0 1 5 0v5" />
  </Ic>
);

export const StudioIc = (p: P) => (
  <Ic {...p}>
    <path className="d" d="M12 3.5 13.9 9 19.5 11l-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2Z" />
    <path d="M12 3.5 13.9 9 19.5 11l-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2Z" />
    <path d="M18.5 16.5v4M16.5 18.5h4" />
  </Ic>
);

export const CalendarIc = (p: P) => (
  <Ic {...p}>
    <rect className="d" x="3.5" y="5" width="17" height="15.5" rx="3" />
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
    <path d="M8 14h2M14 14h2M8 17h2" />
  </Ic>
);
