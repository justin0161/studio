// What Ziggy notices in the owner's real numbers. Pure functions on the posts the platforms
// shared, so every tip is about this business and nothing is made up.
import type { AccountPost, SocialAccount } from "./platforms";

const score = (p: AccountPost) => (p.likes ?? 0) + 2 * (p.comments ?? 0) + 3 * (p.shares ?? 0);
const scored = (posts: AccountPost[]) => posts.filter((p) => p.likes != null || p.comments != null);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type Tip = { key: string; title: string; text: string };

/** The post that did best, across every account. */
export function topPost(accounts: SocialAccount[]): { account: SocialAccount; post: AccountPost } | null {
  let best: { account: SocialAccount; post: AccountPost } | null = null;
  for (const a of accounts) for (const p of scored(a.posts)) if (!best || score(p) > score(best.post)) best = { account: a, post: p };
  return best && score(best.post) > 0 ? best : null;
}

function part(hour: number) {
  return hour < 11 ? "in the morning" : hour < 14 ? "around lunchtime" : hour < 17 ? "in the afternoon" : "in the evening";
}

/** Tips from at least a few real posts. Fewer than 4 scored posts gives no tips: not enough to go on. */
export function tips(accounts: SocialAccount[]): Tip[] {
  const posts = accounts.flatMap((a) => scored(a.posts)).filter((p) => p.at && !Number.isNaN(Date.parse(p.at)));
  if (posts.length < 4) return [];
  const out: Tip[] = [];
  const avg = posts.reduce((s, p) => s + score(p), 0) / posts.length;

  // Best day of the week, when it clearly beats the average.
  const byDay = new Map<number, number[]>();
  for (const p of posts) { const d = new Date(p.at).getDay(); byDay.set(d, [...(byDay.get(d) ?? []), score(p)]); }
  const days = [...byDay].filter(([, v]) => v.length >= 2).map(([d, v]) => ({ d, mean: v.reduce((a, b) => a + b, 0) / v.length }));
  const bestDay = days.sort((a, b) => b.mean - a.mean)[0];
  if (bestDay && avg > 0 && bestDay.mean >= avg * 1.2) {
    out.push({ key: "day", title: `${DAYS[bestDay.d]}s work best`, text: `Your ${DAYS[bestDay.d]} posts get ${Math.round((bestDay.mean / avg - 1) * 100)}% more likes and comments than your average. Ziggy will put your best posts there.` });
  }

  // Time of day.
  const byPart = new Map<string, number[]>();
  for (const p of posts) { const k = part(new Date(p.at).getHours()); byPart.set(k, [...(byPart.get(k) ?? []), score(p)]); }
  const parts = [...byPart].filter(([, v]) => v.length >= 2).map(([k, v]) => ({ k, mean: v.reduce((a, b) => a + b, 0) / v.length }));
  const bestPart = parts.sort((a, b) => b.mean - a.mean)[0];
  if (bestPart && parts.length > 1 && avg > 0 && bestPart.mean >= avg * 1.15) {
    out.push({ key: "time", title: `Post ${bestPart.k}`, text: `Posts that go out ${bestPart.k} do best for you.` });
  }

  // Videos against pictures.
  const vids = posts.filter((p) => p.video), pics = posts.filter((p) => !p.video);
  if (vids.length >= 2 && pics.length >= 2) {
    const v = vids.reduce((s, p) => s + score(p), 0) / vids.length, i = pics.reduce((s, p) => s + score(p), 0) / pics.length;
    if (i > 0 && v >= i * 1.3) out.push({ key: "video", title: "Videos win", text: `Your videos get ${(v / i).toFixed(1)}× the likes and comments of your pictures. Ask Ziggy for more Reels.` });
    else if (v > 0 && i >= v * 1.3) out.push({ key: "photo", title: "Pictures win", text: `Your pictures get ${(i / v).toFixed(1)}× the likes and comments of your videos.` });
  }

  // Questions get answers.
  const q = posts.filter((p) => /\?\s*$|\?\s*\n/.test(p.text)), noQ = posts.filter((p) => !/\?\s*$|\?\s*\n/.test(p.text));
  if (q.length >= 2 && noQ.length >= 2) {
    const c1 = q.reduce((s, p) => s + (p.comments ?? 0), 0) / q.length, c2 = noQ.reduce((s, p) => s + (p.comments ?? 0), 0) / noQ.length;
    if (c1 >= 1 && c1 >= c2 * 1.5) out.push({ key: "question", title: "Ask a question", text: "Posts that end with a question get more comments. Ziggy adds one to your captions." });
  }

  // How often they post.
  const recent = posts.filter((p) => Date.parse(p.at) > Date.now() - 30 * 86_400_000).length;
  if (recent < 4) out.push({ key: "often", title: "Post a bit more often", text: `You've posted ${recent === 0 ? "nothing" : recent === 1 ? "once" : `${recent} times`} in the last 30 days. Three posts a week keeps you in people's feeds. Ziggy can plan them all.` });

  return out.slice(0, 4);
}
