// Which apps are part of building the website, and which help you market it. The apps page and
// the sidebar use this to group them; there's one menu for everything.
import type { AppDef } from "@/lib/apps/catalog";

export type AppKind = "web" | "marketing";

/** Website types (shop, directory, events…) are part of building the website; the rest help you market it. */
export const appMode = (app: Pick<AppDef, "category">): AppKind => (app.category === "build" ? "web" : "marketing");
