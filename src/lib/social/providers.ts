import "server-only";
import { canSeal } from "./crypto";
import { cleanPosts, cleanStats, type AccountPlatform, type AccountPost, type AccountStats, type Provider } from "./platforms";

// How Ziggy talks to each social platform: signing in (OAuth), reading the numbers and recent
// posts, and posting where the platform allows it. Each platform needs its own developer app; its
// keys are server environment variables, and a platform without them can't be connected yet.

const ENV: Record<Provider, [string, string]> = {
  meta: ["META_APP_ID", "META_APP_SECRET"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
  linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
  google: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  x: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
  pinterest: ["PINTEREST_APP_ID", "PINTEREST_APP_SECRET"],
};
const creds = (p: Provider) => ({ id: process.env[ENV[p][0]] ?? "", secret: process.env[ENV[p][1]] ?? "" });

/** A platform can be connected once its developer app keys and the token key are set. */
export function providerReady(p: Provider): boolean {
  const c = creds(p);
  return !!c.id && !!c.secret && canSeal();
}
export const readyProviders = (): Provider[] => (Object.keys(ENV) as Provider[]).filter(providerReady);
/** Which providers use PKCE (a one-time secret proved at the end of the sign-in). */
export const USES_PKCE: Provider[] = ["google", "x"];

const GRAPH = "https://graph.facebook.com/v21.0";

export class ProviderError extends Error {
  constructor(message: string, public expired = false) { super(message); }
}

async function call(url: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  } catch {
    throw new ProviderError("The platform didn't answer. Please try again in a minute.");
  }
  const text = await res.text();
  let j: Record<string, unknown> = {};
  try { j = text ? JSON.parse(text) : {}; } catch { /* not JSON */ }
  if (!res.ok) {
    const e = (j.error ?? {}) as Record<string, unknown>;
    const msg = String((typeof j.error === "string" ? j.error_description ?? j.error : e.message ?? j.message ?? j.detail ?? j.title) ?? `Error ${res.status}`).slice(0, 300);
    throw new ProviderError(msg, res.status === 401 || e.code === 190);
  }
  return j;
}
const form = (o: Record<string, string>) => new URLSearchParams(o).toString();
const basic = (p: Provider) => { const c = creds(p); return `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString("base64")}`; };
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v) ? Number(v) : undefined);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const obj = (v: unknown) => (v && typeof v === "object" ? v as Record<string, unknown> : {});
const arr = (v: unknown) => (Array.isArray(v) ? v.map(obj) : []);
const expiry = (secs: unknown) => { const s = num(secs); return s ? new Date(Date.now() + s * 1000).toISOString() : null; };

/* ------------------------------------------------------------------ signing in */

export function authorizeUrl(p: Provider, redirect: string, state: string, challenge: string): string {
  const id = creds(p).id;
  const q = (base: string, o: Record<string, string>) => `${base}?${new URLSearchParams(o)}`;
  switch (p) {
    case "meta": return q("https://www.facebook.com/v21.0/dialog/oauth", {
      client_id: id, redirect_uri: redirect, state, response_type: "code",
      scope: "pages_show_list,pages_read_engagement,pages_manage_posts,read_insights,instagram_basic,instagram_content_publish,instagram_manage_insights,business_management",
    });
    case "tiktok": return q("https://www.tiktok.com/v2/auth/authorize/", {
      client_key: id, redirect_uri: redirect, state, response_type: "code", scope: "user.info.basic,user.info.profile,user.info.stats,video.list",
    });
    case "linkedin": return q("https://www.linkedin.com/oauth/v2/authorization", {
      client_id: id, redirect_uri: redirect, state, response_type: "code", scope: "openid profile w_member_social",
    });
    case "google": return q("https://accounts.google.com/o/oauth2/v2/auth", {
      client_id: id, redirect_uri: redirect, state, response_type: "code", access_type: "offline", prompt: "consent", include_granted_scopes: "true",
      scope: "https://www.googleapis.com/auth/youtube.readonly", code_challenge: challenge, code_challenge_method: "S256",
    });
    case "x": return q("https://x.com/i/oauth2/authorize", {
      client_id: id, redirect_uri: redirect, state, response_type: "code", scope: "tweet.read tweet.write users.read offline.access",
      code_challenge: challenge, code_challenge_method: "S256",
    });
    case "pinterest": return q("https://www.pinterest.com/oauth/", {
      client_id: id, redirect_uri: redirect, state, response_type: "code", scope: "user_accounts:read,boards:read,pins:read,pins:write",
    });
  }
}

/** An account found after signing in, with its tokens (not yet encrypted). */
export type Found = {
  platform: AccountPlatform; external_id: string; name: string; handle: string; avatar_url: string; url: string;
  access: string; refresh: string; expires_at: string | null; extra: Record<string, string>;
};

/** Swap the code from the sign-in for tokens, and find the accounts they open. */
export async function exchange(p: Provider, code: string, redirect: string, verifier: string): Promise<Found[]> {
  const c = creds(p);
  const post = (url: string, body: Record<string, string>, auth?: string) =>
    call(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", ...(auth ? { authorization: auth } : {}) }, body: form(body) });

  if (p === "meta") {
    const short = await call(`${GRAPH}/oauth/access_token?${form({ client_id: c.id, client_secret: c.secret, redirect_uri: redirect, code })}`);
    const long = await call(`${GRAPH}/oauth/access_token?${form({ grant_type: "fb_exchange_token", client_id: c.id, client_secret: c.secret, fb_exchange_token: str(short.access_token) })}`);
    const user = str(long.access_token) || str(short.access_token);
    // Page tokens made from a long-lived user token don't expire.
    const pages = await call(`${GRAPH}/me/accounts?${form({ access_token: user, limit: "50", fields: "id,name,access_token,link,picture.type(large){url},instagram_business_account{id,username,name,profile_picture_url}" })}`);
    const out: Found[] = [];
    for (const pg of arr(pages.data)) {
      const token = str(pg.access_token);
      if (!token) continue;
      out.push({
        platform: "facebook", external_id: str(pg.id), name: str(pg.name), handle: "", avatar_url: str(obj(obj(pg.picture).data).url),
        url: str(pg.link) || `https://www.facebook.com/${str(pg.id)}`, access: token, refresh: "", expires_at: null, extra: {},
      });
      const ig = obj(pg.instagram_business_account);
      if (str(ig.id)) out.push({
        platform: "instagram", external_id: str(ig.id), name: str(ig.name) || str(ig.username), handle: str(ig.username), avatar_url: str(ig.profile_picture_url),
        url: `https://www.instagram.com/${str(ig.username)}`, access: token, refresh: "", expires_at: null, extra: { page: str(pg.id) },
      });
    }
    return out;
  }

  if (p === "tiktok") {
    const t = await post("https://open.tiktokapis.com/v2/oauth/token/", { client_key: c.id, client_secret: c.secret, code, grant_type: "authorization_code", redirect_uri: redirect });
    const access = str(t.access_token);
    const u = obj(obj((await call("https://open.tiktokapis.com/v2/user/info/?fields=open_id,avatar_url,display_name,username,profile_deep_link", { headers: { authorization: `Bearer ${access}` } })).data).user);
    return [{
      platform: "tiktok", external_id: str(u.open_id) || str(t.open_id), name: str(u.display_name), handle: str(u.username), avatar_url: str(u.avatar_url),
      url: str(u.profile_deep_link) || (str(u.username) ? `https://www.tiktok.com/@${str(u.username)}` : ""), access, refresh: str(t.refresh_token), expires_at: expiry(t.expires_in), extra: {},
    }];
  }

  if (p === "linkedin") {
    const t = await post("https://www.linkedin.com/oauth/v2/accessToken", { grant_type: "authorization_code", code, redirect_uri: redirect, client_id: c.id, client_secret: c.secret });
    const access = str(t.access_token);
    const u = await call("https://api.linkedin.com/v2/userinfo", { headers: { authorization: `Bearer ${access}` } });
    return [{
      platform: "linkedin", external_id: str(u.sub), name: str(u.name), handle: "", avatar_url: str(u.picture), url: "https://www.linkedin.com/in/me",
      access, refresh: str(t.refresh_token), expires_at: expiry(t.expires_in), extra: {},
    }];
  }

  if (p === "google") {
    const t = await post("https://oauth2.googleapis.com/token", { code, client_id: c.id, client_secret: c.secret, redirect_uri: redirect, grant_type: "authorization_code", code_verifier: verifier });
    const access = str(t.access_token);
    const ch = await call("https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&mine=true", { headers: { authorization: `Bearer ${access}` } });
    return arr(ch.items).map((it) => {
      const sn = obj(it.snippet);
      return {
        platform: "youtube" as const, external_id: str(it.id), name: str(sn.title), handle: str(sn.customUrl).replace(/^@/, ""),
        avatar_url: str(obj(obj(sn.thumbnails).default).url), url: `https://www.youtube.com/channel/${str(it.id)}`,
        access, refresh: str(t.refresh_token), expires_at: expiry(t.expires_in), extra: { uploads: str(obj(obj(it.contentDetails).relatedPlaylists).uploads) },
      };
    });
  }

  if (p === "x") {
    const t = await post("https://api.x.com/2/oauth2/token", { code, grant_type: "authorization_code", redirect_uri: redirect, code_verifier: verifier, client_id: c.id }, basic("x"));
    const access = str(t.access_token);
    const u = obj((await call("https://api.x.com/2/users/me?user.fields=profile_image_url,username,name", { headers: { authorization: `Bearer ${access}` } })).data);
    return [{
      platform: "x", external_id: str(u.id), name: str(u.name), handle: str(u.username), avatar_url: str(u.profile_image_url).replace("_normal", "_400x400"),
      url: `https://x.com/${str(u.username)}`, access, refresh: str(t.refresh_token), expires_at: expiry(t.expires_in), extra: {},
    }];
  }

  // Pinterest
  const t = await post("https://api.pinterest.com/v5/oauth/token", { grant_type: "authorization_code", code, redirect_uri: redirect }, basic("pinterest"));
  const access = str(t.access_token);
  const u = await call("https://api.pinterest.com/v5/user_account", { headers: { authorization: `Bearer ${access}` } });
  const boards = await call("https://api.pinterest.com/v5/boards?page_size=25", { headers: { authorization: `Bearer ${access}` } }).catch(() => ({}));
  const board = arr(obj(boards).items)[0];
  return [{
    platform: "pinterest", external_id: str(u.username), name: str(u.business_name) || str(u.username), handle: str(u.username), avatar_url: str(u.profile_image),
    url: `https://www.pinterest.com/${str(u.username)}/`, access, refresh: str(t.refresh_token), expires_at: expiry(t.expires_in), extra: board ? { board: str(board.id), boardName: str(board.name) } : {},
  }];
}

/** A new access token from the refresh token, for platforms whose tokens run out. */
export async function refreshAccess(p: Provider, refresh: string): Promise<{ access: string; refresh: string; expires_at: string | null }> {
  if (!refresh) throw new ProviderError("Sign in again to keep this account connected.", true);
  const c = creds(p);
  const post = (url: string, body: Record<string, string>, auth?: string) =>
    call(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", ...(auth ? { authorization: auth } : {}) }, body: form(body) });
  let t: Record<string, unknown>;
  switch (p) {
    case "tiktok": t = await post("https://open.tiktokapis.com/v2/oauth/token/", { client_key: c.id, client_secret: c.secret, grant_type: "refresh_token", refresh_token: refresh }); break;
    case "google": t = await post("https://oauth2.googleapis.com/token", { client_id: c.id, client_secret: c.secret, grant_type: "refresh_token", refresh_token: refresh }); break;
    case "x": t = await post("https://api.x.com/2/oauth2/token", { grant_type: "refresh_token", refresh_token: refresh, client_id: c.id }, basic("x")); break;
    case "pinterest": t = await post("https://api.pinterest.com/v5/oauth/token", { grant_type: "refresh_token", refresh_token: refresh }, basic("pinterest")); break;
    case "linkedin": t = await post("https://www.linkedin.com/oauth/v2/accessToken", { grant_type: "refresh_token", refresh_token: refresh, client_id: c.id, client_secret: c.secret }); break;
    default: throw new ProviderError("Sign in again to keep this account connected.", true);
  }
  return { access: str(t.access_token), refresh: str(t.refresh_token) || refresh, expires_at: expiry(t.expires_in) };
}

/* ------------------------------------------------------------------ the numbers */

export type Synced = { stats: AccountStats; posts: AccountPost[]; name?: string; avatar_url?: string };

/** The latest numbers and recent posts. Anything the platform won't share is left out. */
export async function syncAccount(platform: AccountPlatform, externalId: string, access: string, extra: Record<string, string>): Promise<Synced> {
  const bearer = { headers: { authorization: `Bearer ${access}` } };
  const id = encodeURIComponent(externalId);

  if (platform === "facebook") {
    const pg = await call(`${GRAPH}/${id}?${form({ access_token: access, fields: "name,followers_count,fan_count,picture.type(large){url}" })}`);
    const posts = await call(`${GRAPH}/${id}/posts?${form({ access_token: access, limit: "12", fields: "id,message,created_time,full_picture,permalink_url,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0),shares" })}`).catch(() => ({}));
    const stats: AccountStats = { followers: num(pg.followers_count) ?? num(pg.fan_count) };
    // Reach over 28 days, where the page shares it.
    const ins = await call(`${GRAPH}/${id}/insights?${form({ access_token: access, metric: "page_impressions_unique", period: "days_28" })}`).catch(() => null);
    const reach = ins ? num(obj(arr(obj(arr(ins.data)[0]).values).at(-1)).value) : undefined;
    if (reach != null) stats.reach = reach;
    return {
      name: str(pg.name), avatar_url: str(obj(obj(pg.picture).data).url), stats: cleanStats(stats),
      posts: cleanPosts(arr(obj(posts).data).map((x) => ({
        id: str(x.id), text: str(x.message), image: str(x.full_picture), url: str(x.permalink_url), at: str(x.created_time),
        likes: num(obj(obj(x.reactions).summary).total_count), comments: num(obj(obj(x.comments).summary).total_count), shares: num(obj(x.shares).count),
      }))),
    };
  }

  if (platform === "instagram") {
    const u = await call(`${GRAPH}/${id}?${form({ access_token: access, fields: "username,name,profile_picture_url,followers_count,follows_count,media_count" })}`);
    const media = await call(`${GRAPH}/${id}/media?${form({ access_token: access, limit: "12", fields: "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count" })}`).catch(() => ({}));
    return {
      name: str(u.name) || str(u.username), avatar_url: str(u.profile_picture_url),
      stats: cleanStats({ followers: num(u.followers_count), following: num(u.follows_count), posts: num(u.media_count) }),
      posts: cleanPosts(arr(obj(media).data).map((x) => ({
        id: str(x.id), text: str(x.caption), image: str(x.media_type) === "VIDEO" ? str(x.thumbnail_url) : str(x.media_url), url: str(x.permalink), at: str(x.timestamp),
        likes: num(x.like_count), comments: num(x.comments_count), video: str(x.media_type) === "VIDEO",
      }))),
    };
  }

  if (platform === "tiktok") {
    const u = obj(obj((await call("https://open.tiktokapis.com/v2/user/info/?fields=open_id,avatar_url,display_name,username,follower_count,following_count,likes_count,video_count", bearer)).data).user);
    const vids = await call("https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,cover_image_url,share_url,like_count,comment_count,share_count,view_count,create_time",
      { method: "POST", headers: { authorization: `Bearer ${access}`, "content-type": "application/json" }, body: JSON.stringify({ max_count: 12 }) }).catch(() => ({}));
    const list = arr(obj(obj(vids).data).videos);
    return {
      name: str(u.display_name), avatar_url: str(u.avatar_url),
      stats: cleanStats({ followers: num(u.follower_count), following: num(u.following_count), likes: num(u.likes_count), posts: num(u.video_count), views: list.length ? list.reduce((s, v) => s + (num(v.view_count) ?? 0), 0) : undefined }),
      posts: cleanPosts(list.map((v) => ({
        id: str(v.id), text: str(v.video_description) || str(v.title), image: str(v.cover_image_url), url: str(v.share_url),
        at: num(v.create_time) ? new Date(num(v.create_time)! * 1000).toISOString() : "", likes: num(v.like_count), comments: num(v.comment_count), shares: num(v.share_count), views: num(v.view_count), video: true,
      }))),
    };
  }

  if (platform === "youtube") {
    const ch = arr((await call(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${id}`, bearer)).items)[0] ?? {};
    const st = obj(ch.statistics);
    let posts: AccountPost[] = [];
    if (extra.uploads) {
      const items = arr(obj(await call(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=12&playlistId=${encodeURIComponent(extra.uploads)}`, bearer).catch(() => ({}))).items);
      const ids = items.map((i) => str(obj(i.contentDetails).videoId)).filter(Boolean);
      if (ids.length) {
        const vids = arr(obj(await call(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(",")}`, bearer).catch(() => ({}))).items);
        posts = cleanPosts(vids.map((v) => {
          const sn = obj(v.snippet), vs = obj(v.statistics);
          return { id: str(v.id), text: str(sn.title), image: str(obj(obj(sn.thumbnails).medium).url), url: `https://www.youtube.com/watch?v=${str(v.id)}`, at: str(sn.publishedAt), likes: num(vs.likeCount), comments: num(vs.commentCount), views: num(vs.viewCount), video: true };
        }));
      }
    }
    return {
      name: str(obj(ch.snippet).title), avatar_url: str(obj(obj(obj(ch.snippet).thumbnails).default).url),
      stats: cleanStats({ followers: st.hiddenSubscriberCount ? undefined : num(st.subscriberCount), views: num(st.viewCount), posts: num(st.videoCount) }),
      posts,
    };
  }

  if (platform === "x") {
    const u = obj((await call(`https://api.x.com/2/users/${id}?user.fields=profile_image_url,public_metrics,name`, bearer)).data);
    const m = obj(u.public_metrics);
    // Recent posts need a paid X API plan; without it, the numbers still show.
    const tw = await call(`https://api.x.com/2/users/${id}/tweets?max_results=10&tweet.fields=created_at,public_metrics&expansions=attachments.media_keys&media.fields=url,preview_image_url`, bearer).catch(() => ({}));
    const media = new Map(arr(obj(obj(tw).includes).media).map((x) => [str(x.media_key), str(x.url) || str(x.preview_image_url)]));
    return {
      name: str(u.name), avatar_url: str(u.profile_image_url).replace("_normal", "_400x400"),
      stats: cleanStats({ followers: num(m.followers_count), following: num(m.following_count), posts: num(m.tweet_count), likes: num(m.like_count) }),
      posts: cleanPosts(arr(obj(tw).data).map((t) => {
        const pm = obj(t.public_metrics);
        const key = str((obj(t.attachments).media_keys as string[] | undefined)?.[0]);
        return { id: str(t.id), text: str(t.text), image: media.get(key) ?? "", url: `https://x.com/i/status/${str(t.id)}`, at: str(t.created_at), likes: num(pm.like_count), comments: num(pm.reply_count), shares: num(pm.retweet_count), views: num(pm.impression_count) };
      })),
    };
  }

  if (platform === "pinterest") {
    const u = await call("https://api.pinterest.com/v5/user_account", bearer);
    const pins = await call("https://api.pinterest.com/v5/pins?page_size=12", bearer).catch(() => ({}));
    return {
      name: str(u.business_name) || str(u.username), avatar_url: str(u.profile_image),
      stats: cleanStats({ followers: num(u.follower_count), following: num(u.following_count), posts: num(u.pin_count), views: num(u.monthly_views) }),
      posts: cleanPosts(arr(obj(pins).items).map((x) => {
        const imgs = obj(obj(x.media).images);
        return { id: str(x.id), text: str(x.title) || str(x.description), image: str(obj(imgs["600x"]).url) || str(obj(imgs["400x300"]).url), url: `https://www.pinterest.com/pin/${str(x.id)}/`, at: str(x.created_at) };
      })),
    };
  }

  // LinkedIn doesn't share a member's numbers or posts with apps.
  const u = await call("https://api.linkedin.com/v2/userinfo", bearer);
  return { name: str(u.name), avatar_url: str(u.picture), stats: {}, posts: [] };
}

/* ------------------------------------------------------------------ posting */

export type Outgoing = { text: string; image?: string; link?: string };

/** Post for the owner. Returns the address of the new post. */
export async function publish(platform: AccountPlatform, externalId: string, handle: string, access: string, extra: Record<string, string>, o: Outgoing): Promise<string> {
  const id = encodeURIComponent(externalId);
  const json = (body: unknown, more: Record<string, string> = {}) => ({ method: "POST", headers: { authorization: `Bearer ${access}`, "content-type": "application/json", ...more }, body: JSON.stringify(body) });

  if (platform === "facebook") {
    const r = o.image
      ? await call(`${GRAPH}/${id}/photos`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form({ access_token: access, url: o.image, caption: o.text }) })
      : await call(`${GRAPH}/${id}/feed`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form({ access_token: access, message: o.text, ...(o.link ? { link: o.link } : {}) }) });
    return `https://www.facebook.com/${str(r.post_id) || str(r.id)}`;
  }
  if (platform === "instagram") {
    if (!o.image) throw new ProviderError("Instagram posts need a picture.");
    const c = await call(`${GRAPH}/${id}/media`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form({ access_token: access, image_url: o.image, caption: o.text }) });
    const p = await call(`${GRAPH}/${id}/media_publish`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form({ access_token: access, creation_id: str(c.id) }) });
    const link = await call(`${GRAPH}/${encodeURIComponent(str(p.id))}?${form({ access_token: access, fields: "permalink" })}`).catch(() => ({}));
    return str(obj(link).permalink) || `https://www.instagram.com/${handle}`;
  }
  if (platform === "x") {
    const r = await call("https://api.x.com/2/tweets", json({ text: [o.text, o.link].filter(Boolean).join("\n\n").slice(0, 280) }));
    return `https://x.com/${handle || "i"}/status/${str(obj(r.data).id)}`;
  }
  if (platform === "linkedin") {
    const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      ...json({
        author: `urn:li:person:${externalId}`, lifecycleState: "PUBLISHED",
        specificContent: { "com.linkedin.ugc.ShareContent": {
          shareCommentary: { text: o.text },
          shareMediaCategory: o.link ? "ARTICLE" : "NONE",
          ...(o.link ? { media: [{ status: "READY", originalUrl: o.link }] } : {}),
        } },
        visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
      }, { "X-Restli-Protocol-Version": "2.0.0" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new ProviderError(`LinkedIn said no (${res.status}).`, res.status === 401);
    const urn = res.headers.get("x-restli-id") ?? "";
    return urn ? `https://www.linkedin.com/feed/update/${urn}` : "https://www.linkedin.com/feed/";
  }
  if (platform === "pinterest") {
    if (!o.image) throw new ProviderError("Pins need a picture.");
    if (!extra.board) throw new ProviderError("Make a board on Pinterest first, then connect again.");
    const r = await call("https://api.pinterest.com/v5/pins", json({
      board_id: extra.board, title: o.text.split("\n")[0].slice(0, 100), description: o.text.slice(0, 500), ...(o.link ? { link: o.link } : {}),
      media_source: { source_type: "image_url", url: o.image },
    }));
    return `https://www.pinterest.com/pin/${str(r.id)}/`;
  }
  throw new ProviderError("Post this one in the app: the platform doesn't let other apps post for you yet.");
}
