import type { Metadata } from "next";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { phoneReady } from "@/lib/phone/twilio";
import { PhoneLine, type PhoneThread } from "./PhoneLine";

export const metadata: Metadata = { title: "Dot's phone line" };

/** Dot's phone line: connect a number, forward missed calls to it, and see every conversation. */
export default async function PhonePage() {
  const ctx = await getContext();
  const site = await getCurrentSite();
  const supabase = await createClient();
  const { data: line } = site
    ? await supabase.from("phone_lines").select("business_number,dot_number,status,auto_reply").eq("site_id", site.id).maybeSingle()
    : { data: null };
  let threads: PhoneThread[] = [];
  if (site && line) {
    const { data: ts } = await supabase.from("phone_threads").select("id,caller,state,last_at").eq("site_id", site.id).order("last_at", { ascending: false }).limit(20);
    const ids = (ts ?? []).map((t) => t.id as string);
    const { data: ms } = ids.length
      ? await supabase.from("phone_messages").select("thread_id,direction,kind,body,status,created_at").in("thread_id", ids).order("created_at").limit(1000)
      : { data: [] };
    threads = (ts ?? []).map((t) => ({
      id: t.id as string, caller: t.caller as string, lastAt: t.last_at as string,
      state: t.state as PhoneThread["state"],
      messages: (ms ?? []).filter((m) => m.thread_id === t.id).map((m) => ({ direction: m.direction as "in" | "out", kind: m.kind as "call" | "sms", body: m.body as string, status: m.status as string, at: m.created_at as string })),
    }));
  }
  return (
    <div className="mx-auto max-w-[920px] pb-10">
      <header className="flex items-center gap-4">
        <span className="grid size-[4.5rem] shrink-0 place-items-center rounded-[20px] bg-[radial-gradient(120%_100%_at_50%_0%,#fff,#ffe4e6)] shadow-card ring-1 ring-line dark:bg-[radial-gradient(120%_100%_at_50%_0%,#2a1a1f,#1a1216)]">
          <EmployeeAvatar id="dot" className="size-[4.25rem] translate-y-1" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.035em] sm:text-[32px]">Dot&apos;s phone line</h1>
          <p className="mt-1 text-[14.5px] text-ink-3">Every call you miss gets a text back in seconds, and Dot keeps the conversation going until you call them back.</p>
        </div>
      </header>
      <PhoneLine
        siteId={site?.id ?? null}
        siteName={site?.name ?? ""}
        ready={phoneReady()}
        admin={ctx.profile.is_admin}
        canEdit={canEdit(ctx.role)}
        line={line ? { business: line.business_number as string, dot: (line.dot_number as string) ?? "", status: line.status as string, autoReply: line.auto_reply as boolean } : null}
        threads={threads}
      />
    </div>
  );
}
