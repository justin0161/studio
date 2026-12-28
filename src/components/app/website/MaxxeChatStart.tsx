"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Globe, ImageIcon } from "lucide-react";
import Link from "next/link";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { cn } from "@/lib/utils";

type Msg = { from: "maxxe" | "you"; text: string };
type Step = "what" | "extras" | "done";

const IDEAS = ["A bakery in Brighton", "A plumber in Leeds", "A yoga studio in Bristol", "A wedding photographer"];
const EXTRAS = ["Online bookings", "A menu or price list", "A photo gallery", "Customer reviews"];

/**
 * Starting a website feels like chatting to Maxxe: Maxxe asks what you'd like made, you answer in
 * your own words, Maxxe asks one quick follow-up, then hands it all to the builder (which asks for
 * the name next). The replies are fixed questions, not AI: nothing is claimed that isn't happening.
 */
export function MaxxeChatStart({ firstName, disabled }: { firstName: string; disabled: boolean }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "maxxe", text: firstName ? `Hi ${firstName}! I'm Maxxe, your web designer.` : "Hi! I'm Maxxe, your web designer." },
    { from: "maxxe", text: "What website would you like me to make? Tell me about your business in a sentence." },
  ]);
  const [step, setStep] = useState<Step>("what");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [about, setAbout] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [msgs, typing]);

  // Maxxe "types" for a moment before each reply, like a real chat.
  const reply = (lines: string[], then?: () => void) => {
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, ...lines.map((t) => ({ from: "maxxe" as const, text: t }))]); then?.(); box.current?.focus(); }, 750);
  };

  const finish = (extras: string[]) => {
    setStep("done");
    const prompt = extras.length ? `${about}. Please include: ${extras.join(", ")}.` : about;
    reply(["Perfect, I have everything I need. Let's give it a name and I'll start building."], () => {
      setTimeout(() => router.push(`/app/create?prompt=${encodeURIComponent(prompt.slice(0, 4000))}`), 700);
    });
  };

  const send = (value = text) => {
    const v = value.trim();
    if (disabled || typing || step === "done" || !v) return;
    if (step === "what" && v.length < 8) {
      setMsgs((m) => [...m, { from: "you", text: v }]);
      setText("");
      return reply(["Could you tell me a little more? For example what you do and where you're based."]);
    }
    setMsgs((m) => [...m, { from: "you", text: v }]);
    setText("");
    if (step === "what") {
      setAbout(v);
      setStep("extras");
      reply(["Lovely, that sounds great!", "Is there anything you'd like on it? Pick any below or type your own. Or just say \"that's it\"."]);
    } else {
      finish(/^(that'?s it|no|nope|nothing|skip)\.?$/i.test(v) ? picked : [...picked, v]);
    }
  };

  const toggle = (x: string) => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]));

  return (
    <section aria-label="Chat with Maxxe" className="mx-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-panel shadow-[0_40px_90px_-40px_rgba(30,64,175,.55)] ring-1 ring-line">
      {/* Who you're talking to */}
      <header className="flex items-center gap-3 border-b border-line bg-[linear-gradient(180deg,#eff5ff,transparent)] px-5 py-3.5 dark:bg-[linear-gradient(180deg,rgba(108,71,255,.18),transparent)]">
        <EmployeeAvatar id="maxxe" mood="happy" className="size-16 shrink-0" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight">Maxxe</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ink-3"><span className="size-1.5 rounded-full bg-good" />Your web designer</p>
        </div>
      </header>

      {/* The conversation */}
      <div role="log" aria-live="polite" className="flex max-h-[46vh] min-h-[260px] flex-col gap-2 overflow-y-auto px-4 py-5 sm:px-5">
        {msgs.map((m, i) => {
          const first = i === 0 || msgs[i - 1].from !== m.from;
          return m.from === "maxxe" ? (
            <div key={i} className="flex items-end gap-2 animate-fade-up">
              <span className="w-7 shrink-0">{first && <EmployeeAvatar id="maxxe" className="size-10" />}</span>
              <p className="max-w-[85%] rounded-[20px] rounded-bl-md bg-soft px-4 py-2.5 text-[14.5px] leading-relaxed text-ink">{m.text}</p>
            </div>
          ) : (
            <p key={i} className="ms-auto max-w-[85%] animate-fade-up rounded-[20px] rounded-br-md bg-[linear-gradient(135deg,#8f75ff,#6c47ff)] px-4 py-2.5 text-[14.5px] leading-relaxed text-white">{m.text}</p>
          );
        })}
        {typing && (
          <div className="flex items-end gap-2" aria-label="Maxxe is typing">
            <span className="w-7 shrink-0" />
            <span className="flex gap-1 rounded-[20px] rounded-bl-md bg-soft px-4 py-3.5">
              {[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${d * 120}ms` }} />)}
            </span>
          </div>
        )}

        {/* Quick answers */}
        {!typing && step === "what" && msgs.length === 2 && (
          <div className="ms-9 mt-1 flex flex-wrap gap-1.5">
            {IDEAS.map((x) => (
              <button key={x} type="button" disabled={disabled} onClick={() => { setText(`${x} `); box.current?.focus(); }}
                className="rounded-full bg-panel px-3 py-1.5 text-[13px] font-medium text-[#4527c9] ring-1 ring-inset ring-[#6c47ff]/25 transition hover:bg-[#eff5ff] dark:text-[#bdd3fd]">{x}</button>
            ))}
          </div>
        )}
        {!typing && step === "extras" && (
          <div className="ms-9 mt-1 flex flex-wrap gap-1.5">
            {EXTRAS.map((x) => (
              <button key={x} type="button" aria-pressed={picked.includes(x)} onClick={() => toggle(x)}
                className={cn("rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ring-inset transition",
                  picked.includes(x) ? "bg-[#6c47ff] text-white ring-[#6c47ff]" : "bg-panel text-[#4527c9] ring-[#6c47ff]/25 hover:bg-[#eff5ff] dark:text-[#bdd3fd]")}>{x}</button>
            ))}
            <button type="button" onClick={() => { setMsgs((m) => [...m, { from: "you", text: picked.length ? picked.join(", ") : "That's it" }]); finish(picked); }}
              className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover">{picked.length ? "Done" : "That's it"}</button>
          </div>
        )}
        <div ref={end} />
      </div>

      {/* Your reply */}
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-line p-3">
        <label htmlFor="maxxe-reply" className="sr-only">Reply to Maxxe</label>
        <div className="flex items-end gap-2 rounded-2xl bg-soft p-1.5 ring-1 ring-inset ring-line focus-within:ring-[#6c47ff]/50">
          <textarea id="maxxe-reply" ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000}
            disabled={disabled || step === "done"} autoFocus
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={step === "what" ? "e.g. A family-run Italian restaurant in Manchester" : step === "extras" ? "Type anything else, or \"that's it\"" : "Starting your website…"}
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] leading-relaxed outline-none placeholder:text-ink-3 [field-sizing:content]" />
          <button type="submit" aria-label="Send" disabled={disabled || typing || step === "done" || !text.trim()}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6c47ff] text-white transition hover:bg-[#4527c9] disabled:opacity-40">
            <ArrowUp className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12.5px] text-ink-3">
          <Link href="/app/create?mode=url" className="inline-flex items-center gap-1.5 hover:text-ink"><Globe className="size-3.5" />Redesign my current website</Link>
          <Link href="/app/create?mode=image" className="inline-flex items-center gap-1.5 hover:text-ink"><ImageIcon className="size-3.5" />Match a look I like</Link>
        </div>
      </form>
    </section>
  );
}
