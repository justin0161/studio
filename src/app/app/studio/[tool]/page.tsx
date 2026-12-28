import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { hasAiTeam } from "@/lib/employees/roster";
import { memberOf } from "@/lib/employees/chat";
import { deskFor } from "@/lib/employees/desks";
import { studioTool, STUDIO_TOOLS } from "@/lib/studio/tools";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { FreeTool } from "@/components/tools/FreeTools";
import { QrTool } from "@/app/tools/qr-code-generator/QrTool";
import { WriteTool } from "@/components/studio/WriteTool";
import { MediaTool } from "@/components/studio/MediaTool";
import { replicateReady } from "@/lib/ai/replicate";
import { STUDIO_ICON } from "@/components/studio/StudioIcons";

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }): Promise<Metadata> {
  const t = studioTool((await params).tool);
  return { title: t ? `${t.name} · AI Studio` : "AI Studio" };
}

export default async function StudioToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const t = studioTool((await params).tool);
  if (!t) notFound();
  if (t.kind === "link") redirect(t.href);
  const ctx = await getContext();
  const m = memberOf(t.member);
  const Icon = STUDIO_ICON[t.id];
  const more = STUDIO_TOOLS.filter((x) => x.group === t.group && x.id !== t.id).slice(0, 4);

  return (
    <div className="animate-fade-up">
      <Link href="/app/studio" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4 rtl:rotate-180" />AI Studio</Link>
      <header className="mt-4 flex flex-wrap items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${t.color}1f`, color: t.color }}>{Icon && <Icon className="size-6" />}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.7rem] font-semibold leading-tight tracking-[-0.03em]">{t.name}</h1>
          <p className="mt-0.5 text-[14px] text-ink-3">{t.short}</p>
        </div>
        <Link href={deskFor(t.member)} className="inline-flex items-center gap-2 rounded-full bg-panel py-1 pe-3.5 ps-1 text-[13px] font-medium shadow-card ring-1 ring-line hover:bg-soft">
          <EmployeeAvatar id={t.member} still className="size-10" /><span>Made by <strong className="font-semibold">{m.name}</strong></span>
        </Link>
      </header>

      <div className="mt-6">
        {t.kind === "write" && <WriteTool tool={t.id} fields={t.fields} cta={t.cta} color={t.color} live={aiLive()} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} />}
        {t.kind === "media" && <MediaTool kind={t.media} color={t.color} ready={replicateReady()} unlocked={hasAiTeam(ctx.plan)} canEdit={canEdit(ctx.role)} />}
        {t.kind === "free" && <FreeTool tool={t.tool} />}
        {t.kind === "qr" && <QrTool />}
        {t.kind === "soon" && (
          <div className="relative overflow-hidden rounded-[28px] bg-panel px-6 py-14 text-center shadow-card ring-1 ring-line">
            <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={{ background: `radial-gradient(60% 80% at 50% 0%, ${t.color}26, transparent 70%)` }} />
            <div className="relative">
              <EmployeeAvatar id={t.member} className="mx-auto size-28" />
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-[12.5px] font-semibold text-ink-2 ring-1 ring-inset ring-line"><Clock className="size-3.5" />Coming soon</p>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-2">{t.detail}</p>
              <Link href="/app/studio/posts" className="mt-6 inline-flex h-11 items-center rounded-2xl bg-ink px-5 text-[14px] font-semibold text-on-ink hover:bg-ink-hover">Make designed posts with {m.name} now</Link>
            </div>
          </div>
        )}
      </div>

      {more.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[1.05rem] font-semibold tracking-[-0.02em]">More in the Studio</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {more.map((x) => {
              const I = STUDIO_ICON[x.id];
              return (
                <li key={x.id}>
                  <Link href={x.kind === "link" ? x.href : `/app/studio/${x.id}`} className="flex h-full items-center gap-3 rounded-2xl bg-panel p-3 shadow-card ring-1 ring-line transition hover:bg-soft">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${x.color}1f`, color: x.color }}>{I && <I className="size-4" />}</span>
                    <span className="min-w-0 truncate text-[13.5px] font-medium">{x.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
