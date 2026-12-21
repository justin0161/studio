import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { getUsage, recordUsage } from "@/lib/ai/service";
import { claudeTranslate, TRANSLATE_MODEL } from "@/lib/ai/claude";
import { sameOrigin } from "@/lib/http/origin";
import { isLanguage, languageNames } from "@/i18n/languages";
import { validTranslation } from "@/i18n/engine";
import catalogList from "@/i18n/catalog.json";

export const maxDuration = 60;

// Only Work Office App's own interface text can be translated here: anything that isn't
// in the build-time catalog is ignored, so this can't be used as a general
// translation service. Results are cached in memory and shared, since they are
// produced on the server and not supplied by users.
const CATALOG = new Set(catalogList as string[]);
const memory = new Map<string, Map<string, string>>();
const MAX_BATCH = 150;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  // Not an error: the browser then uses its own on-device translator instead.
  if (!aiLive()) return NextResponse.json({ available: false, translations: {} });

  let body: { lang?: unknown; texts?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const lang = body.lang;
  if (!isLanguage(lang) || lang === "en") return NextResponse.json({ error: "Unknown language" }, { status: 400 });
  const texts = [...new Set((Array.isArray(body.texts) ? body.texts : []).filter((t): t is string => typeof t === "string" && CATALOG.has(t)))].slice(0, MAX_BATCH);
  if (!texts.length) return NextResponse.json({ translations: {} });

  const cache = memory.get(lang) ?? memory.set(lang, new Map()).get(lang)!;
  const translations: Record<string, string> = {};
  const missing: string[] = [];
  for (const t of texts) { const hit = cache.get(t); if (hit) translations[t] = hit; else missing.push(t); }
  if (!missing.length) return NextResponse.json({ translations });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ available: false, translations: {} });
  const ctx = await getContext();

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await supabase.from("ai_usage").select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId).eq("kind", "translate").gte("created_at", since);
  if ((count ?? 0) >= 20) return NextResponse.json({ error: "Slow down" }, { status: 429 });
  const usage = await getUsage(supabase, ctx);
  if (usage.costUsd >= usage.costCap) return NextResponse.json({ available: false, translations: {} });

  try {
    const r = await claudeTranslate({ language: languageNames(lang).english, code: lang, texts: missing });
    missing.forEach((src, i) => {
      const out = r.out[i];
      if (validTranslation(src, out)) { cache.set(src, out); translations[src] = out; }
    });
    await recordUsage(supabase, ctx, { kind: "translate", demo: false, model: r.model, input: r.input, output: r.output });
    return NextResponse.json({ translations });
  } catch (e) {
    await recordUsage(supabase, ctx, { kind: "translate", demo: false, model: TRANSLATE_MODEL, success: false, error: e instanceof Error ? e.message : "failed" });
    return NextResponse.json({ error: "Translation failed" }, { status: 502 });
  }
}
