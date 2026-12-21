// Who sits where: the team's order in the sidebar, and which teammate's work a page is.
import { TEAM, type Member, type MemberId } from "@/lib/employees/roster";
import { DESK, deskFor } from "@/lib/employees/desks";

/** The order the team sits in the sidebar, under Work Office App. */
export const SIDEBAR_ORDER: MemberId[] = ["dot", "pip", "ziggy", "penny", "millie", "bruno", "ace", "maxxe"];

/** The team in the sidebar's order, without anyone who's been let go. */
export const teamInOrder = (fired: string[] = []) => {
  const rank = (m: Member) => { const i = SIDEBAR_ORDER.indexOf(m.id); return i < 0 ? 99 : i; };
  return TEAM.filter((m) => !fired.includes(m.id)).sort((a, b) => rank(a) - rank(b));
};

export { deskFor };

/** Everything about your website is Maxxe's. */
const WEBSITE_PATHS = ["/app/website", "/app/sites", "/app/connect", "/app/hosting", "/app/domains", "/app/analytics", "/app/templates", "/app/apps", "/app/create", "/app/edit"];

/** The teammate whose work this page is, if any. */
export const memberAt = (path: string): MemberId | null => {
  for (const [id, base] of Object.entries(DESK)) if (path === base || path.startsWith(base + "/")) return id as MemberId;
  if (WEBSITE_PATHS.some((b) => path === b || path.startsWith(b + "/"))) return "maxxe";
  return null;
};
