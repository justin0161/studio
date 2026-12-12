// Renders a cleaned blog post body as React elements. No HTML strings are ever injected:
// only the node types and marks in lib/apps/rich.ts exist, and links are checked again here.
import type { ReactNode } from "react";
import { richHeadings, safeHref, safeImage, type RichNode } from "@/lib/apps/rich";
import { DISPLAY, RADIUS } from "./kit";

function Inline({ node }: { node: RichNode }): ReactNode {
  if (node.type === "hardBreak") return <br />;
  if (node.type !== "text" || !node.text) return null;
  let out: ReactNode = node.text;
  for (const m of node.marks ?? []) {
    if (m.type === "bold") out = <strong className="font-semibold text-[var(--s-text)]">{out}</strong>;
    else if (m.type === "italic") out = <em>{out}</em>;
    else if (m.type === "underline") out = <u>{out}</u>;
  }
  const link = node.marks?.find((m) => m.type === "link");
  const href = link ? safeHref(link.attrs?.href) : "";
  if (href) {
    const external = /^https?:\/\//i.test(href);
    out = <a href={href} className="font-medium text-[var(--s-accent)] underline decoration-1 underline-offset-[3px] hover:decoration-2"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{out}</a>;
  }
  return out;
}

const inlines = (nodes: RichNode[] = []) => nodes.map((n, i) => <Inline key={i} node={n} />);

function Block({ node, id }: { node: RichNode; id?: string }): ReactNode {
  switch (node.type) {
    case "paragraph": return node.content?.length ? <p>{inlines(node.content)}</p> : null;
    case "heading": {
      return node.attrs?.level === 3
        ? <h3 id={id} className={`${DISPLAY} scroll-mt-24 pt-2 text-[1.3rem] leading-snug text-[var(--s-text)]`}>{inlines(node.content)}</h3>
        : <h2 id={id} className={`${DISPLAY} scroll-mt-24 pt-4 text-[1.7rem] leading-tight text-[var(--s-text)]`}>{inlines(node.content)}</h2>;
    }
    case "bulletList": return <ul className="list-disc space-y-2 pl-6 marker:text-[var(--s-muted)]">{(node.content ?? []).map((c, i) => <Block key={i} node={c} />)}</ul>;
    case "orderedList": return <ol start={node.attrs?.start} className="list-decimal space-y-2 pl-6 marker:text-[var(--s-muted)]">{(node.content ?? []).map((c, i) => <Block key={i} node={c} />)}</ol>;
    case "listItem": return <li className="pl-1 [&>p]:m-0 [&>ol]:mt-2 [&>ul]:mt-2">{(node.content ?? []).map((c, i) => <Block key={i} node={c} />)}</li>;
    case "blockquote": return <blockquote className="space-y-4 border-l-[3px] border-[var(--s-primary)] pl-5 text-[1.15em] italic text-[var(--s-text)]">{(node.content ?? []).map((c, i) => <Block key={i} node={c} />)}</blockquote>;
    case "horizontalRule": return <hr className="my-10 border-[var(--s-border)]" />;
    case "image": {
      const src = safeImage(node.attrs?.src);
      if (!src) return null;
      return (
        <figure className="my-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={node.attrs?.alt ?? ""} loading="lazy" decoding="async" className={`w-full ${RADIUS} border border-[var(--s-border)]`} />
          {node.attrs?.alt && <figcaption className="mt-2 text-center text-[14px] text-[var(--s-muted)]">{node.attrs.alt}</figcaption>}
        </figure>
      );
    }
    default: return null;
  }
}

export function RichContent({ doc, className = "" }: { doc: unknown; className?: string }) {
  const content = doc && typeof doc === "object" && Array.isArray((doc as { content?: unknown }).content) ? ((doc as { content: RichNode[] }).content) : [];
  // Top-level headings get the ids the contents list links to, in order.
  const ids = richHeadings(doc).map((h) => h.id);
  let h = 0;
  const idFor = content.map((n) => (n.type === "heading" ? ids[h++] : undefined));
  return (
    <div className={`space-y-5 text-[17.5px] leading-[1.8] text-[var(--s-text)]/90 [overflow-wrap:anywhere] ${className}`}>
      {content.map((n, i) => <Block key={i} node={n} id={idFor[i]} />)}
    </div>
  );
}
