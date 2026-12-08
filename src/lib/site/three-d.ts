// The kinds of 3D a theme can have, for the "3D themes" section of the theme library.
// Each comes from a scroll-driven scene on the theme's home page (see schema.ts).

import { immersivePhotos, type Template } from "./templates";

export const DIMENSIONS = [
  { key: "cube", label: "Turning cube", text: "A solid cube of your photos turns a side at a time" },
  { key: "helix", label: "Spiral staircase", text: "Photos climb a 3D spiral as you scroll" },
  { key: "stack", label: "Card deck", text: "A deck of photo cards, dealt one by one" },
  { key: "wall", label: "Tilted wall", text: "An isometric wall of photos glides past" },
  { key: "orbit", label: "Photo ring", text: "A carousel of photos turning in 3D space" },
  { key: "depth", label: "Fly-through", text: "Photos rush past towards the viewer" },
  { key: "showcase", label: "Spinning objects", text: "Photos become thick 3D discs and tiles that spin" },
  { key: "story", label: "Scroll story", text: "Full-screen scenes that wipe in one after another" },
] as const;
export type DimensionKey = (typeof DIMENSIONS)[number]["key"];

/** The kinds of 3D on a theme's home page, in the order they appear in DIMENSIONS. */
export function dimensionsOf(tpl: Template): DimensionKey[] {
  const im = tpl.immersive;
  if (!im) return [];
  const has: Record<DimensionKey, boolean> = {
    cube: im.space?.variant === "cube", helix: im.space?.variant === "helix", stack: im.space?.variant === "stack", wall: im.space?.variant === "wall",
    orbit: !!im.orbit, depth: !!im.depth, showcase: !!im.showcase, story: !!im.story,
  };
  return DIMENSIONS.map((d) => d.key).filter((k) => has[k]);
}

/** A few photos from a theme's 3D scenes, for previews of the effect. */
export const dimensionPhotos = (tpl: Template, n = 6) => (tpl.immersive ? immersivePhotos(tpl.immersive).slice(0, n) : []);
