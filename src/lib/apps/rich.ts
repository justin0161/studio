// Rich text for blog posts. The editor produces a small tree of blocks (paragraphs, headings,
// lists, quotes, images, dividers) with bold, italic, underline and links. Everything is cleaned
// against a strict allow-list on the server, and the public pages render the tree as React
// elements, so a post can never carry scripts, styles or unknown HTML.

export type RichMark = { type: "bold" | "italic" | "underline" | "link"; attrs?: { href: string } };
export type RichNode = {
  type: "doc" | "paragraph" | "heading" | "bulletList" | "orderedList" | "listItem" | "blockquote" | "horizontalRule" | "image" | "hardBreak" | "text";
  attrs?: { level?: 2 | 3; start?: number; src?: string; alt?: string };
  content?: RichNode[];
  text?: string;
  marks?: RichMark[];
};
export type RichDoc = { type: "doc"; content: RichNode[] };

const BLOCKS = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "horizontalRule", "image"] as const;
const CHILDREN: Record<string, readonly string[]> = {
  doc: BLOCKS,
  paragraph: ["text", "hardBreak"],
  heading: ["text", "hardBreak"],
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: ["paragraph", "bulletList", "orderedList"],
  blockquote: ["paragraph", "heading", "bulletList", "orderedList"],
};
const INLINE = new Set(["text", "hardBreak"]);
const MAX_NODES = 6000;
const MAX_TEXT = 120_000;

/** A link a visitor can safely follow: web addresses, email, phone, a page on this website or a heading on this page. */
export function safeHref(v: unknown): string {
  const s = typeof v === "string" ? v.trim().slice(0, 1000) : "";
  if (!s || /[\s<>"'`]/.test(s)) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) {
    try { const u = new URL(s); return ["http:", "https:", "mailto:", "tel:"].includes(u.protocol) ? s : ""; } catch { return ""; }
  }
  if (/^\/(?!\/)[\w\-./?=&%#]*$/.test(s) || /^#[\w-]+$/.test(s)) return s;
  // "example.com/page" typed without https://
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(s)) return `https://${s}`;
  return "";
}
export const safeImage = (v: unknown) => {
  const s = typeof v === "string" ? v.trim().slice(0, 600) : "";
  return /^https:\/\/[^\s<>"'`]+$/.test(s) ? s : "";
};

type Budget = { nodes: number; text: number };

function cleanMarks(raw: unknown): RichMark[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: RichMark[] = [];
  for (const m of raw.slice(0, 6)) {
    const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
    if (o.type === "bold" || o.type === "italic" || o.type === "underline") { if (!out.some((x) => x.type === o.type)) out.push({ type: o.type }); }
    else if (o.type === "link" && !out.some((x) => x.type === "link")) {
      const href = safeHref((o.attrs as Record<string, unknown> | undefined)?.href);
      if (href) out.push({ type: "link", attrs: { href } });
    }
  }
  return out.length ? out : undefined;
}

function cleanNode(o: Record<string, unknown>, b: Budget, depth: number): RichNode | null {
  if (--b.nodes < 0) return null;
  const a = (o.attrs && typeof o.attrs === "object" ? o.attrs : {}) as Record<string, unknown>;
  switch (o.type) {
    case "text": {
      const text = typeof o.text === "string" ? o.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, Math.max(0, b.text)) : "";
      if (!text) return null;
      b.text -= text.length;
      const marks = cleanMarks(o.marks);
      return marks ? { type: "text", text, marks } : { type: "text", text };
    }
    case "hardBreak": return { type: "hardBreak" };
    case "horizontalRule": return { type: "horizontalRule" };
    case "image": {
      const src = safeImage(a.src);
      if (!src) return null;
      const alt = typeof a.alt === "string" ? a.alt.trim().slice(0, 200) : "";
      return { type: "image", attrs: { src, alt } };
    }
  }
  const type = o.type as RichNode["type"];
  if (!(type in CHILDREN) || type === "doc") return null;
  const content = cleanChildren(type, o.content, b, depth + 1);
  if (type === "paragraph") return content.length ? { type, content } : { type };
  if (!content.length) return null;
  if (type === "heading") return { type, attrs: { level: a.level === 3 || a.level === 4 ? 3 : 2 }, content };
  if (type === "orderedList") {
    const start = typeof a.start === "number" && Number.isInteger(a.start) && a.start > 1 && a.start < 10000 ? a.start : undefined;
    return start ? { type, attrs: { start }, content } : { type, content };
  }
  return { type, content };
}

function cleanChildren(parent: string, raw: unknown, b: Budget, depth: number): RichNode[] {
  if (!Array.isArray(raw) || depth > 8) return [];
  const allowed = CHILDREN[parent] ?? [];
  const out: RichNode[] = [];
  let loose: RichNode[] = [];
  const flush = () => { if (loose.length) out.push({ type: "paragraph", content: loose }); loose = []; };
  for (const r of raw) {
    if (b.nodes <= 0) break;
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const type = String(o.type ?? "");
    if (allowed.includes(type)) {
      flush();
      const n = cleanNode(o, b, depth);
      if (n) out.push(n);
    } else if (INLINE.has(type) && allowed.includes("paragraph")) {
      const n = cleanNode(o, b, depth);
      if (n) loose.push(n);
    } else if (Array.isArray(o.content)) {
      // An unknown or misplaced container (a code block, a list item outside a list...): keep what's inside.
      const inlineParent = parent === "paragraph" || parent === "heading";
      if (!inlineParent) flush();
      const textOnly = !inlineParent && !Object.hasOwn(CHILDREN, type) && allowed.includes("paragraph") && o.content.every((c) => INLINE.has(String((c as Record<string, unknown>)?.type)));
      if (textOnly) {
        const inner = cleanChildren("paragraph", o.content, b, depth + 1);
        if (inner.length) out.push({ type: "paragraph", content: inner });
      } else out.push(...cleanChildren(parent, o.content, b, depth + 1));
    }
  }
  flush();
  return out;
}

/** Cleans a post body against the allow-list. Returns null when there's nothing in it. */
export function cleanRich(raw: unknown): RichDoc | null {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (o.type !== "doc") return null;
  const content = cleanChildren("doc", o.content, { nodes: MAX_NODES, text: MAX_TEXT }, 0);
  // Trailing empty paragraphs the editor leaves behind aren't worth keeping.
  while (content.length && content[content.length - 1].type === "paragraph" && !content[content.length - 1].content) content.pop();
  const doc: RichDoc = { type: "doc", content };
  return richText(doc).trim() || content.some((n) => n.type === "image") ? doc : null;
}

export function isRichDoc(v: unknown): v is RichDoc {
  return !!v && typeof v === "object" && (v as RichDoc).type === "doc" && Array.isArray((v as RichDoc).content);
}

/** The words of a post, one block per line, for summaries, search and reading time. */
export function richText(doc: unknown): string {
  if (!isRichDoc(doc)) return "";
  const lines: string[] = [];
  const inline = (n: RichNode): string => (n.type === "text" ? n.text ?? "" : n.type === "hardBreak" ? " " : (n.content ?? []).map(inline).join(""));
  const walk = (nodes: RichNode[]) => {
    for (const n of nodes) {
      if (n.type === "paragraph" || n.type === "heading") lines.push(inline(n));
      else if (n.content) walk(n.content);
    }
  };
  walk(doc.content);
  return lines.filter((l) => l.trim()).join("\n");
}

/** About how long a post takes to read, at 230 words a minute. */
export function readingMinutes(doc: unknown): number {
  const words = richText(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

/** A one or two sentence summary from the start of a post, for lists and search results. */
export function richExcerpt(doc: unknown, max = 160): string {
  const text = richText(doc).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (end > max * 0.5) return cut.slice(0, end + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\-–]$/, "")}…`;
}

/** An id for a heading so the contents list can link to it. */
export const headingId = (text: string) => text.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";

/** The post's headings, for a contents list. Ids are made unique in order. */
export function richHeadings(doc: unknown): { id: string; text: string; level: 2 | 3 }[] {
  if (!isRichDoc(doc)) return [];
  const seen = new Map<string, number>();
  return doc.content.filter((n) => n.type === "heading").map((n) => {
    const text = (n.content ?? []).map((c) => c.text ?? "").join("").trim();
    const base = headingId(text);
    const k = (seen.get(base) ?? 0) + 1;
    seen.set(base, k);
    return { id: k > 1 ? `${base}-${k}` : base, text, level: n.attrs?.level === 3 ? 3 : 2 };
  });
}

/* ---------------------------------------------------------------- simple text to rich text */

function inlineMd(s: string): RichNode[] {
  const out: RichNode[] = [];
  const re = /\*\*(.+?)\*\*|(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    if (m.index > last) out.push({ type: "text", text: s.slice(last, m.index) });
    if (m[1]) out.push({ type: "text", text: m[1], marks: [{ type: "bold" }] });
    else if (m[2]) out.push({ type: "text", text: m[2], marks: [{ type: "italic" }] });
    else {
      const href = safeHref(m[4]);
      out.push(href ? { type: "text", text: m[3], marks: [{ type: "link", attrs: { href } }] } : { type: "text", text: m[3] });
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ type: "text", text: s.slice(last) });
  return out.filter((n) => n.text);
}

/**
 * Plain text with light Markdown (## headings, - bullets, 1. numbers, > quotes, **bold**,
 * *italic*, [links](https://...) and blank lines between paragraphs) as a post body. Used for
 * AI drafts and for text pasted from elsewhere.
 */
export function richFromText(text: string): RichDoc {
  const blocks: RichNode[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let para: string[] = [];
  let list: { type: "bulletList" | "orderedList"; items: string[]; start: number } | null = null;
  const endPara = () => { if (para.length) blocks.push({ type: "paragraph", content: inlineMd(para.join(" ")) }); para = []; };
  const endList = () => {
    if (list) {
      const node: RichNode = { type: list.type, content: list.items.map((i) => ({ type: "listItem", content: [{ type: "paragraph", content: inlineMd(i) }] })) };
      if (list.type === "orderedList" && list.start > 1) node.attrs = { start: list.start };
      blocks.push(node);
    }
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    let m: RegExpExecArray | null;
    if (!line) { endPara(); endList(); continue; }
    if ((m = /^(#{1,4})\s+(.+)$/.exec(line))) { endPara(); endList(); blocks.push({ type: "heading", attrs: { level: m[1].length >= 3 ? 3 : 2 }, content: inlineMd(m[2].replace(/\*\*/g, "")) }); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { endPara(); endList(); blocks.push({ type: "horizontalRule" }); continue; }
    if ((m = /^[-*•]\s+(.+)$/.exec(line))) { endPara(); if (list?.type !== "bulletList") { endList(); list = { type: "bulletList", items: [], start: 1 }; } list.items.push(m[1]); continue; }
    if ((m = /^(\d{1,4})[.)]\s+(.+)$/.exec(line))) { endPara(); if (list?.type !== "orderedList") { endList(); list = { type: "orderedList", items: [], start: Number(m[1]) }; } list.items.push(m[2]); continue; }
    if ((m = /^>\s?(.*)$/.exec(line))) { endPara(); endList(); const last = blocks[blocks.length - 1]; const p: RichNode = { type: "paragraph", content: inlineMd(m[1]) };
      if (last?.type === "blockquote") last.content!.push(p); else blocks.push({ type: "blockquote", content: [p] }); continue; }
    endList();
    para.push(line);
  }
  endPara(); endList();
  return cleanRich({ type: "doc", content: blocks }) ?? { type: "doc", content: [] };
}

/** A post body as light Markdown, the reverse of richFromText. Used to send a draft to the AI writing help. */
export function richToMarkdown(doc: unknown): string {
  if (!isRichDoc(doc)) return "";
  const inline = (nodes: RichNode[] = []) => nodes.map((n) => {
    if (n.type === "hardBreak") return " ";
    let s = n.text ?? "";
    for (const m of n.marks ?? []) {
      if (m.type === "bold") s = `**${s}**`;
      else if (m.type === "italic") s = `*${s}*`;
      else if (m.type === "link" && m.attrs?.href) s = `[${s}](${m.attrs.href})`;
    }
    return s;
  }).join("");
  const block = (n: RichNode, prefix = ""): string => {
    switch (n.type) {
      case "paragraph": return prefix + inline(n.content);
      case "heading": return `${n.attrs?.level === 3 ? "###" : "##"} ${inline(n.content)}`;
      case "bulletList": return (n.content ?? []).map((li) => (li.content ?? []).map((c, k) => block(c, k ? "  " : "- ")).join("\n")).join("\n");
      case "orderedList": return (n.content ?? []).map((li, j) => (li.content ?? []).map((c, k) => block(c, k ? "   " : `${(n.attrs?.start ?? 1) + j}. `)).join("\n")).join("\n");
      case "blockquote": return (n.content ?? []).map((c) => block(c, "> ")).join("\n");
      case "horizontalRule": return "---";
      case "image": return "";
      default: return "";
    }
  };
  return doc.content.map((n) => block(n)).filter(Boolean).join("\n\n");
}
