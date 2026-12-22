/**
 * Features that are built but switched off for now. Flip one to true to bring it back:
 * its pages, menu items and links all follow these switches.
 */
/** Maxxe Points: earning, the points page, and upgrading with points. */
export const POINTS_ON = false;
/** Learn: the courses in the app and the public course pages. */
export const LEARN_ON = false;
/** Testing: anyone can switch their workspace to Business (or back to Free) for free, no card. */
export const FREE_UPGRADES = true;
/**
 * One account, one website: no workspaces to switch between and no second website. Each account
 * makes or connects one website and everything (the team, apps, enquiries) works on that one.
 */
export const ONE_WEBSITE = true;
/**
 * The business brain: Morgan's "What I know" notes, the Brain button, website scanning and
 * "Remember that…" in chat. While off, nothing about it shows and chats don't save notes;
 * notes already saved are kept and the team still reads them.
 */
export const BRAIN_ON = false;
/**
 * The AI team (Morgan, Dot, Pip, Ziggy, Penny, Millie, Bruno and Ace), the AI Studio and the
 * team's tools (workflows, calendar). While off, the product is a website builder with Maxxe
 * as its only helper: those pages redirect and nothing links to them.
 */
export const TEAM_ON = false;

/** The pages that belong to the AI team (see TEAM_ON). */
export const TEAM_PATHS = ["/app/employees", "/app/morgan", "/app/ghozio", "/app/workflows", "/app/calendar", "/app/studio", "/app/brain"];

/** Is this link one of the AI team's pages, while the team is switched off? */
export const teamOff = (href: string) => !TEAM_ON && TEAM_PATHS.some((p) => href === p || href.startsWith(p + "/") || href.startsWith(p + "?") || href.startsWith(p + "#"));
