import { ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { launchNeighbours, launchTool, LAUNCH_TOOLS, stageOf } from "@/lib/tools/launch";
import { marketingHref } from "@/lib/domains";
import { toolExamples, type ToolExample } from "./examples";
import { MarkDone, ProgressCount } from "./LaunchClient";
import { TOOL_ICONS } from "./icons";

type ToolInfo = { slug: string; name: string; blurb: string };

/** Where this tool sits in the Launch Centre, with the steps either side. */
export function LaunchStepper({ slug }: { slug: string }) {
  const t = launchTool(slug);
  if (!t) return null;
  const { index, prev, next } = launchNeighbours(slug);
  const stage = stageOf(t.stage);
  return (
    <nav aria-label="Business Launch Centre" className="rounded-2xl border border-black/[.08] bg-[#faf9f6] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <a href={marketingHref("/tools")} className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#151420] hover:underline">
          <Rocket className="size-4 text-[#3a2fb4]" />{`Launch Centre · Stage ${stage.step}: ${stage.title} · Step ${index + 1} of ${LAUNCH_TOOLS.length}`}
        </a>
        <div className="flex flex-wrap items-center gap-3"><ProgressCount /><MarkDone slug={slug} /></div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-black/[.06] pt-2 text-[13.5px]">
        {prev ? <a href={marketingHref(`/tools/${prev.slug}`)} className="inline-flex min-w-0 items-center gap-1 text-[#4a4658] hover:text-[#151420]"><ArrowLeft className="size-3.5 shrink-0" /><span className="truncate">{prev.name}</span></a> : <span />}
        {next ? <a href={marketingHref(`/tools/${next.slug}`)} className="inline-flex min-w-0 items-center gap-1 font-semibold text-[#151420] hover:underline"><span className="truncate">{`Next: ${next.name}`}</span><ArrowRight className="size-3.5 shrink-0" /></a>
          : <a href={marketingHref("/tools")} className="inline-flex items-center gap-1 font-semibold text-[#151420] hover:underline">Back to the Launch Centre<ArrowRight className="size-3.5" /></a>}
      </div>
    </nav>
  );
}

function Output({ ex }: { ex: ToolExample }) {
  const o = ex.output;
  if (o.kind === "list") return <ul className="flex flex-wrap gap-2">{o.items.map((x) => <li key={x} className="max-w-full break-all rounded-full bg-white px-3 py-1.5 text-[14px] font-medium ring-1 ring-black/[.08]">{x}</li>)}</ul>;
  if (o.kind === "texts") return <div className="grid gap-3">{o.items.map((x) => <div key={x.label} className="rounded-xl bg-white p-4 ring-1 ring-black/[.06]"><p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#77748a]">{x.label}</p><p className="mt-1.5 text-[14.5px] leading-relaxed">{x.text}</p></div>)}</div>;
  if (o.kind === "images") return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {o.items.map((x) => <div key={x.alt} className={`flex items-center justify-center rounded-xl bg-white p-3 ring-1 ring-black/[.06] ${x.wide ? "sm:col-span-1 lg:col-span-1" : ""}`}><img src={x.src} alt={x.alt} loading="lazy" decoding="async" className="h-auto max-h-56 w-full object-contain" /></div>)}
    </div>
  );
  if (o.kind === "code") return <pre className="max-h-72 overflow-auto rounded-xl bg-[#151420] p-4 text-[12.5px] leading-relaxed text-[#e4e2f0]"><code>{o.code}</code></pre>;
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {o.items.map((x) => <div key={x.label} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 ring-1 ring-black/[.06]"><dt className="text-[13.5px] text-[#4a4658]">{x.label}</dt><dd className={`text-end text-[14px] font-semibold ${x.good === true ? "text-[#047857]" : x.good === false ? "text-[#b91c1c]" : ""}`}>{x.value}</dd></div>)}
    </dl>
  );
}

/** Real results from this tool, made by its own engine with example details. */
export function ToolExamples({ slug, name }: { slug: string; name: string }) {
  const list = toolExamples(slug);
  if (!list.length) return null;
  return (
    <section aria-labelledby="examples" className="mx-auto max-w-5xl px-5 pt-14 sm:px-8">
      <h2 id="examples" className="text-[1.6rem] font-semibold tracking-[-0.03em]">{`Examples from the ${name.toLowerCase()}`}</h2>
      <p className="mt-1 text-[15px] text-[#4a4658]">Real results from this tool, made with the example details shown. The businesses are examples, not customers.</p>
      <div className="mt-6 grid gap-4">
        {list.map((ex) => (
          <article key={ex.business} className="rounded-[22px] border border-black/[.08] bg-[#faf9f6] p-5 sm:p-6">
            <h3 className="text-[1.1rem] font-semibold tracking-[-0.015em]">{ex.business}</h3>
            <dl className="mt-2 grid gap-x-6 gap-y-1 text-[13.5px] sm:grid-cols-2">
              {ex.input.map((i) => <div key={i.label} className="min-w-0"><dt className="inline text-[#77748a]">{`${i.label}: `}</dt><dd className="inline break-words text-[#2b2938]">{i.value}</dd></div>)}
            </dl>
            <div className="mt-4"><Output ex={ex} /></div>
            {ex.note && <p className="mt-3 text-[13px] text-[#77748a]">{ex.note}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

/** The next tools to open from this one. */
export function RelatedTools({ slug, tools }: { slug: string; tools: ToolInfo[] }) {
  const t = launchTool(slug);
  const list = (t?.related ?? []).map((s) => tools.find((x) => x.slug === s)).filter((x): x is ToolInfo => !!x);
  if (!list.length) return null;
  return (
    <section aria-labelledby="related-tools">
      <h2 id="related-tools" className="text-[1.6rem] font-semibold tracking-[-0.03em]">Related free tools</h2>
      <p className="mt-1 text-[15px] text-[#4a4658]">Carry on with the next steps of your launch.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((r) => {
          const Icon = TOOL_ICONS[r.slug];
          return (
            <li key={r.slug}>
              <a href={marketingHref(`/tools/${r.slug}`)} className="group flex h-full flex-col rounded-[20px] bg-[#f6f5f2] p-5 transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-22px_rgba(17,17,24,.4)]">
                {Icon && <span className="flex size-9 items-center justify-center rounded-xl bg-[#151420] text-white"><Icon className="size-4" /></span>}
                <span className="mt-3 text-[15.5px] font-semibold">{r.name}</span>
                <span className="mt-1 flex-1 text-[13.5px] leading-snug text-[#4a4658]">{r.blurb}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-semibold">Open<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
              </a>
            </li>
          );
        })}
        <li>
          <a href={marketingHref("/tools")} className="group flex h-full flex-col justify-between rounded-[20px] border border-dashed border-black/20 p-5 transition hover:border-black/40">
            <span className="text-[15.5px] font-semibold">{`All ${LAUNCH_TOOLS.length} free tools`}</span>
            <span className="mt-1 text-[13.5px] leading-snug text-[#4a4658]">See every step of the Business Launch Centre and tick off what you&apos;ve done.</span>
            <span className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-semibold">Launch Centre<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
          </a>
        </li>
      </ul>
    </section>
  );
}
