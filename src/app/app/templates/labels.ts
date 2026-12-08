// What the template filters are called on screen. Kept here (not in lib/site) so
// they're picked up for translation; the keys match lib/site/templates.ts and
// lib/site/template-search.ts.

type Labels = Record<string, { label: string }>;

export const CATEGORY_LABELS: Labels = {
  food: { label: "Food & drink" }, health: { label: "Health & wellbeing" }, beauty: { label: "Beauty & grooming" }, fitness: { label: "Fitness & sport" },
  trades: { label: "Home & trades" }, professional: { label: "Professional services" }, creative: { label: "Creative & portfolio" }, retail: { label: "Shops & retail" },
  stays: { label: "Hotels & stays" }, events: { label: "Events & travel" }, property: { label: "Property" }, tech: { label: "Tech & agencies" },
  education: { label: "Education & childcare" }, community: { label: "Community & charity" }, motoring: { label: "Motoring" }, pets: { label: "Pets & animals" },
};
export const PAGE_LABELS: Labels = { one: { label: "One page" }, small: { label: "2–4 pages" }, large: { label: "5+ pages" } };
export const MOTION_LABELS: Labels = { animated: { label: "Animated" }, cinematic: { label: "Cinematic" } };
export const LOOK_LABELS: Labels = { editorial: { label: "Editorial" }, bold: { label: "Bold" }, soft: { label: "Soft" } };
export const COLOUR_LABELS: Labels = {
  light: { label: "Light" }, dark: { label: "Dark" }, red: { label: "Red" }, orange: { label: "Orange" }, yellow: { label: "Yellow" }, green: { label: "Green" },
  teal: { label: "Teal" }, blue: { label: "Blue" }, purple: { label: "Purple" }, pink: { label: "Pink" }, neutral: { label: "Black & white" },
};
export const SORT_LABELS: Labels = { best: { label: "Best match" }, name: { label: "Name A–Z" }, "most-pages": { label: "Most pages" }, "fewest-pages": { label: "Fewest pages" } };

/** The on-screen label for a filter option, falling back to the library's own. */
export const labelFor = (labels: Labels, key: string, fallback: string) => labels[key]?.label ?? fallback;

/** The kinds of 3D (lib/site/three-d.ts), as shown in the "3D themes" section. */
export const DIMENSION_LABELS: Record<string, { label: string; text: string }> = {
  cube: { label: "Turning cube", text: "A solid cube of photos turns one side at a time" },
  helix: { label: "Spiral staircase", text: "Photos climb a 3D spiral as you scroll" },
  stack: { label: "Card deck", text: "A deck of photo cards, dealt one by one" },
  wall: { label: "Tilted wall", text: "An isometric wall of photos glides past" },
  orbit: { label: "Photo ring", text: "A carousel of photos turning in 3D space" },
  depth: { label: "Fly-through", text: "Photos rush past towards the viewer" },
  showcase: { label: "Spinning objects", text: "Photos become thick discs and tiles that spin" },
  story: { label: "Scroll story", text: "Full-screen scenes wipe in one after another" },
};
