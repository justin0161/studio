// The app has two sides, picked with the toggle at the top of the sidebar:
// Website (build it, run it, see who visits) and Marketing (Ghozio and the AI team win you customers).
// Every page belongs to one side, so the menu always shows the right set; a few pages are yours on both.

export type Space = "website" | "marketing";
export const SPACE_COOKIE = "caspa_space";
export const SPACE_HOME: Record<Space, string> = { website: "/app/website", marketing: "/app" };

const WEBSITE = ["/app/website", "/app/leads", "/app/analytics", "/app/templates", "/app/apps", "/app/hosting", "/app/domains", "/app/sites", "/app/create", "/app/connect"];
const MARKETING = ["/app/employees", "/app/brain", "/app/workflows"];
const under = (path: string, base: string) => path === base || path.startsWith(base + "/");

/** The side a page belongs to, or null for pages that are yours on both (notes, settings). */
export function spaceOf(path: string): Space | null {
  if (path === "/app" || path === "/app/") return "marketing";
  if (WEBSITE.some((b) => under(path, b))) return "website";
  if (MARKETING.some((b) => under(path, b))) return "marketing";
  return null;
}

export const isSpace = (v: unknown): v is Space => v === "website" || v === "marketing";
