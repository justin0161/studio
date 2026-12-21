// The welcome intro video: its chapters and the captions shown over it.
// Captions are drawn on the page (not burned into the video) so they're translated with the rest of the app.
// Times are in seconds of the finished video (public/video/caspa-intro.*).

export const INTRO_VIDEO = { mp4: "/video/caspa-intro.mp4", webm: "/video/caspa-intro.webm", poster: "/video/caspa-intro-poster.webp" };

export type IntroChapter = { t: number; title: string };
export type IntroCue = { t: number; end: number; text: string };

export const INTRO_CHAPTERS: IntroChapter[] = [
  { t: 0.0, title: "Your dashboard" },
  { t: 7.38, title: "Create a website" },
  { t: 21.47, title: "Edit by asking" },
  { t: 27.36, title: "Check and publish" },
  { t: 45.44, title: "Add apps" },
  { t: 53.56, title: "Learn and get help" },
];
export const INTRO_CUES: IntroCue[] = [
  { t: 0.22, end: 7.52, text: "Your dashboard: everything lives here" },
  { t: 7.52, end: 12.35, text: "Describe your business in a sentence" },
  { t: 12.35, end: 16.67, text: "Give it a name" },
  { t: 16.67, end: 21.82, text: "Work Office App designs every page for you" },
  { t: 21.82, end: 27.36, text: "Change anything, just by asking" },
  { t: 27.36, end: 39.57, text: "Check it, then publish in one click" },
  { t: 40.18, end: 45.44, text: "Live on the web, on phones and computers" },
  { t: 45.44, end: 53.56, text: "Add apps: search, bookings, reviews and more" },
  { t: 53.56, end: 58.46, text: "Learn as you go, at your own pace" },
  { t: 58.46, end: 65.42, text: "Stuck? Ask Morgan any time" },
];
export const INTRO_DURATION = 66.04;

/** The chapter playing at a given time. */
export const chapterAt = (t: number) => {
  let i = 0;
  INTRO_CHAPTERS.forEach((c, k) => { if (t >= c.t) i = k; });
  return i;
};
export const cueAt = (t: number) => INTRO_CUES.find((c) => t >= c.t && t < c.end) ?? null;

/** Opens the intro from anywhere in the app (Learn, the help menu, the user menu). */
export const INTRO_EVENT = "caspa:intro";
export function openIntro() {
  window.dispatchEvent(new CustomEvent(INTRO_EVENT));
}
