/** The sidebar colours: soft, quiet tints that sit well with the purple brand, plus one dark. Shared by the server (cookie) and the picker. */
export const SB_TONES = [
  { id: "mist", name: "Mist", fill: "#f6f6f8" },
  { id: "white", name: "White", fill: "#ffffff" },
  { id: "lilac", name: "Lilac", fill: "#f3f0ff" },
  { id: "sky", name: "Sky", fill: "#ecf4ff" },
  { id: "sage", name: "Sage", fill: "#edf4ef" },
  { id: "sand", name: "Sand", fill: "#f7f2e9" },
  { id: "midnight", name: "Midnight", fill: "#15151c" },
] as const;
export type SbTone = (typeof SB_TONES)[number]["id"];
export const isSbTone = (v: unknown): v is SbTone => SB_TONES.some((t) => t.id === v);

