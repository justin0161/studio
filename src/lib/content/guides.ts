import type { Article } from "./types";
import { GUIDES_START } from "./guides-start";
import { GUIDES_FOUND } from "./guides-found";
import { GUIDES_CUSTOMERS, GUIDES_SELL } from "./guides-customers";
import { GUIDES_AGENCIES, GUIDES_RULES } from "./guides-rules";

/** Every guide in the blog (the original posts live in src/lib/blog.ts). */
export const GUIDES: Article[] = [...GUIDES_START, ...GUIDES_FOUND, ...GUIDES_CUSTOMERS, ...GUIDES_SELL, ...GUIDES_RULES, ...GUIDES_AGENCIES];
