import type { MemberId } from "@/lib/employees/roster";

/** A teammate's photo, by member id. Only members that have one are listed. */
export type Portraits = Partial<Record<MemberId, string>>;

/** Who each teammate looks like, as a starting point for their portrait (an admin can change it). */
export const PORTRAIT_LOOKS: Record<MemberId, string> = {
  caspa: "a confident, warm man in his early forties, short dark hair, smart navy blazer over an open-collar shirt",
  pip: "a cheerful young person in their twenties with curly hair and a bright, open smile, casual green cardigan",
  bruno: "a calm, dependable person in their fifties with a neat short beard, rolled-up sleeves, mustard work shirt",
  millie: "a kind, caring person in their thirties with shoulder-length hair, soft orange knit jumper",
  ziggy: "a creative young man in his twenties with a stylish haircut, pink overshirt, relaxed and playful",
  dot: "a friendly woman in her thirties wearing a slim headset, red blouse, attentive and welcoming",
  ace: "a sharp, upbeat man in his thirties, clean-shaven, indigo polo shirt, focused and confident",
  penny: "a thoughtful woman in her forties with glasses and tied-back hair, green blazer, warm smile",
  maxxe: "a stylish designer in their late twenties with bold glasses and a teal jacket, creative and precise",
  poppy: "a warm, cheerful woman in her late twenties with a pink flower in her hair and a rose-pink top, smiling",
  quinn: "a tidy, friendly person in their thirties with round glasses, teal shirt, holding a clipboard",
  scout: "a curious, sharp marketer in their thirties with a warm smile, violet knit jumper, notebook in hand",
};

/** The same studio style for everyone, so the team looks like one team. */
export function portraitPrompt(look: string, color: string): string {
  return `Professional studio headshot photo of ${look.trim()}, head and shoulders, friendly natural smile, looking at the camera, soft even studio lighting, plain solid background in the colour ${color}, sharp focus, photorealistic, high detail, no text`;
}

export const isPortraitUrl = (v: unknown): v is string => typeof v === "string" && /^https:\/\/[^\s"'<>]+$/.test(v) && v.length < 600;

/** Keep only well-formed entries from the stored setting. */
export function cleanPortraits(raw: unknown): Portraits {
  const out: Portraits = {};
  if (!raw || typeof raw !== "object") return out;
  for (const id of Object.keys(PORTRAIT_LOOKS) as MemberId[]) {
    const v = (raw as Record<string, unknown>)[id];
    if (isPortraitUrl(v)) out[id] = v;
  }
  return out;
}
