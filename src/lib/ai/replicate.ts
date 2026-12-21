import "server-only";

// Pictures and videos from a sentence, made with Replicate (replicate.com). The key is the server
// environment variable REPLICATE_API_TOKEN; it is never sent to a browser. Which models are used can
// be changed with REPLICATE_IMAGE_MODEL / REPLICATE_VIDEO_MODEL ("owner/name"), without a code change.

const API = "https://api.replicate.com/v1";
const token = () => process.env.REPLICATE_API_TOKEN?.trim() ?? "";

export const IMAGE_MODEL = process.env.REPLICATE_IMAGE_MODEL || "black-forest-labs/flux-1.1-pro";
export const VIDEO_MODEL = process.env.REPLICATE_VIDEO_MODEL || "minimax/video-01";
/** Rough cost of one picture / one video in US dollars, for the plan's AI spending cap. */
export const IMAGE_USD = Number(process.env.REPLICATE_IMAGE_USD || 0.04);
export const VIDEO_USD = Number(process.env.REPLICATE_VIDEO_USD || 0.5);

export const replicateReady = () => token().length > 10;

export type Shape = "square" | "portrait" | "landscape" | "tall";
export const ASPECT: Record<Shape, string> = { square: "1:1", portrait: "4:5", landscape: "16:9", tall: "9:16" };

export type Prediction = { id: string; status: "starting" | "processing" | "succeeded" | "failed" | "canceled"; output: unknown; error: unknown };

export class ReplicateError extends Error {}

const isModel = (m: string) => /^[a-z0-9][a-z0-9._-]{0,60}\/[a-z0-9][a-z0-9._-]{0,80}$/i.test(m);

async function call(path: string, init: RequestInit = {}): Promise<Prediction> {
  if (!replicateReady()) throw new ReplicateError("Pictures and videos aren't switched on yet.");
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(70_000), headers: { authorization: `Bearer ${token()}`, "content-type": "application/json", ...(init.headers ?? {}) } });
  } catch {
    throw new ReplicateError("The picture service didn't answer. Please try again in a minute.");
  }
  const j = await res.json().catch(() => ({})) as Partial<Prediction> & { detail?: string };
  if (res.status === 401 || res.status === 403) throw new ReplicateError("The picture service turned the key down. Check REPLICATE_API_TOKEN.");
  if (res.status === 402) throw new ReplicateError("The picture service account needs billing set up.");
  if (res.status === 429) throw new ReplicateError("The picture service is busy. Please try again in a minute.");
  if (!res.ok || typeof j.id !== "string") throw new ReplicateError("The picture service couldn't make that. Try describing it differently.");
  return { id: j.id, status: (j.status ?? "starting") as Prediction["status"], output: j.output ?? null, error: j.error ?? null };
}

/** Start a picture or video. `wait` holds the request open for up to a minute, which is enough for most pictures. */
export function startPrediction(model: string, input: Record<string, unknown>, wait = false): Promise<Prediction> {
  if (!isModel(model)) throw new ReplicateError("The picture model setting isn't valid.");
  return call(`/models/${model}/predictions`, { method: "POST", body: JSON.stringify({ input }), headers: wait ? { prefer: "wait=60" } : {} });
}

export function getPrediction(id: string): Promise<Prediction> {
  if (!/^[a-z0-9]{8,64}$/i.test(id)) throw new ReplicateError("Unknown job.");
  return call(`/predictions/${id}`);
}

/** The first file a finished prediction made. */
export function outputUrl(p: Prediction): string | null {
  const o = Array.isArray(p.output) ? p.output[0] : p.output;
  return typeof o === "string" ? o : null;
}

/** Results are only ever fetched from Replicate's own file host, so a crafted answer can't make the server fetch anything else. */
export function isReplicateFile(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && (u.hostname === "replicate.delivery" || u.hostname.endsWith(".replicate.delivery"));
  } catch { return false; }
}

const TYPES: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "video/mp4": "mp4" };

/** Download a finished file (pictures up to 15 MB, videos up to 60 MB). */
export async function downloadOutput(url: string, kind: "image" | "video"): Promise<{ bytes: ArrayBuffer; type: string; ext: string }> {
  if (!isReplicateFile(url)) throw new ReplicateError("The picture service sent back something unexpected.");
  let res: Response;
  try { res = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(60_000) }); }
  catch { throw new ReplicateError("Couldn't fetch the finished file. Please try again."); }
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!res.ok || !ext || (kind === "image") !== type.startsWith("image/")) throw new ReplicateError("The picture service sent back something unexpected.");
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > (kind === "image" ? 15 : 60) * 1024 * 1024) throw new ReplicateError("The finished file was too big to keep.");
  return { bytes, type, ext };
}

/** What we send to the models. Plain inputs that the default models accept. */
export function imageInput(prompt: string, shape: Shape): Record<string, unknown> {
  return { prompt, aspect_ratio: ASPECT[shape], output_format: "webp" };
}
export function videoInput(prompt: string): Record<string, unknown> {
  return { prompt };
}

/** A friendly message for a failed prediction (the model's own error text isn't shown, it can be technical). */
export function failedMessage(p: Prediction): string {
  const e = typeof p.error === "string" ? p.error.toLowerCase() : "";
  if (e.includes("nsfw") || e.includes("safety") || e.includes("flagged")) return "That description can't be made. Try describing it differently.";
  return "That one didn't work. Try describing it differently.";
}
