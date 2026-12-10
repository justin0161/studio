import type { Article } from "./types";
import { INDUSTRIES_TRADES } from "./industries-trades";
import { INDUSTRIES_PERSONAL } from "./industries-personal";
import { INDUSTRIES_LOCAL } from "./industries-local";

/** "Websites for…" pages, one per type of business. */
export const INDUSTRIES: Article[] = [...INDUSTRIES_TRADES, ...INDUSTRIES_PERSONAL, ...INDUSTRIES_LOCAL].sort((a, b) => a.title.localeCompare(b.title));
