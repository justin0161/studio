import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function PromptBar({ hero, autoFocus }: { hero?: boolean; autoFocus?: boolean }) {
  return (
    <form action="/app/create" method="get"
      className={cn("group relative flex w-full items-center gap-2 rounded-2xl bg-panel p-1.5 shadow-[0_0_0_1px_rgba(9,9,11,.09),0_1px_2px_rgba(9,9,11,.05),0_12px_32px_-16px_rgba(15,123,108,.35)] transition focus-within:shadow-[0_0_0_1px_rgba(15,123,108,.55),0_0_0_4px_rgba(15,123,108,.12),0_12px_32px_-16px_rgba(15,123,108,.45)]")}>
      <Sparkles className={cn("ms-2.5 shrink-0 text-accent", hero ? "size-5" : "size-[18px]")} />
      <label htmlFor="home-prompt" className="sr-only">Describe the website you want</label>
      <input id="home-prompt" name="prompt" autoFocus={autoFocus} required minLength={8} maxLength={4000} autoComplete="off"
        placeholder={hero ? "Describe your business, e.g. a florist in Bath…" : "Describe a business, e.g. a florist in Bath…"}
        className={cn("min-w-0 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-ink-3", hero ? "py-3 text-[16px]" : "py-2 text-[14.5px]")} />
      <button className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink font-medium text-on-ink transition hover:bg-ink-hover", hero ? "h-11 px-5 text-[14.5px]" : "h-9 px-3.5 text-[13.5px]")}>
        <span className="hidden sm:inline">{hero ? "Build my website" : "Build"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}
