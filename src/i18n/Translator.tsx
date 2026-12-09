"use client";

import { useEffect } from "react";
import { compile, norm, sourceKey, translatable, translate, validTranslation, type Compiled, type Dict } from "./engine";
import { isBundled } from "./languages";
import { setLiveTranslator } from "./live";
import { siteNameFromHost } from "@/lib/domains";

// Translates the whole interface in place. React renders English; this swaps
// each piece of interface text (and placeholders, tooltips and labels) for the
// chosen language and keeps doing so as the page changes. Anything marked
// translate="no" (people's own website content, names, messages) is left alone.

const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP = 'script,style,noscript,code,pre,textarea,svg,iframe,[translate="no"],.notranslate,[contenteditable="true"],[data-no-translate]';
const CACHE = (l: string) => `caspa-i18n:${l}`;
const AI_OFF = "caspa-i18n-ai-off";

type BrowserTranslator = { translate(text: string): Promise<string> };
type TranslatorApi = {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<BrowserTranslator>;
};

function readCache(lang: string): Dict {
  try { return JSON.parse(localStorage.getItem(CACHE(lang)) || "{}") as Dict; } catch { return {}; }
}
function writeCache(lang: string, d: Dict) {
  try { const s = JSON.stringify(d); if (s.length < 2_000_000) localStorage.setItem(CACHE(lang), s); } catch { /* storage full or blocked */ }
}

export function Translator() {
  useEffect(() => {
    const html = document.documentElement;
    // Published websites (/s/… or name.caspa.website) are in their owner's words and never translated.
    const lang = location.pathname.startsWith("/s/") || siteNameFromHost(location.host) !== null ? "en" : html.lang;
    const reveal = () => html.classList.remove("i18n-pending");
    if (!lang || lang === "en" || lang.startsWith("en-")) { reveal(); return; }

    let stopped = false;
    let dict: Dict = {};
    let c: Compiled = compile({});
    let catalog: Compiled | null = null;
    let catalogLoading: Promise<void> | null = null;
    const textState = new WeakMap<Node, { out: string }>();
    const attrState = new WeakMap<Element, Map<string, string>>();
    const rawWanted = new Set<string>();
    const queue = new Set<string>();
    const tried = new Set<string>();
    let flushTimer: number | undefined;
    let aiOff = false;
    try { aiOff = sessionStorage.getItem(AI_OFF) === lang; } catch { /* ignore */ }
    let browserTr: BrowserTranslator | null | undefined;
    let pausedUntil = 0;

    const skipped = (el: Element | null) => !el || !!el.closest(SKIP);
    const wrap = (src: string, tr: string) => (src.match(/^\s*/)?.[0] ?? "") + tr + (src.match(/\s*$/)?.[0] ?? "");

    function want(text: string) {
      if (!translatable(text)) return;
      rawWanted.add(norm(text));
      if (flushTimer === undefined) flushTimer = window.setTimeout(flush, 250);
    }

    function doText(n: Text) {
      const v = n.nodeValue ?? "";
      const s = textState.get(n);
      if (s && s.out === v) return;
      if (!translatable(v) || skipped(n.parentElement)) return;
      const tr = translate(c, v);
      if (tr == null) { want(v); return; }
      const out = wrap(v, tr);
      textState.set(n, { out });
      if (out !== v) n.nodeValue = out;
    }

    function doAttr(el: Element, a: string) {
      const v = el.getAttribute(a);
      if (!v) return;
      const m = attrState.get(el);
      if (m?.get(a) === v) return;
      if (!translatable(v) || skipped(el)) return;
      const tr = translate(c, v);
      if (tr == null) { want(v); return; }
      (m ?? attrState.set(el, new Map()).get(el)!).set(a, tr);
      if (tr !== v) el.setAttribute(a, tr);
    }

    function walk(root: Node) {
      if (root.nodeType === Node.TEXT_NODE) { doText(root as Text); return; }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      if (el.closest(SKIP)) return;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      for (let n: Node | null = w.currentNode; n; n = w.nextNode()) {
        if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
        else for (const a of ATTRS) if ((n as Element).hasAttribute(a)) doAttr(n as Element, a);
      }
    }

    let titleOut = "";
    function doTitle() {
      const t = document.title;
      if (!t || t === titleOut) return;
      const parts = t.split(" · ");
      const out = parts.map((p) => translate(c, p) ?? (want(p), p)).join(" · ");
      titleOut = out;
      if (out !== t) document.title = out;
    }

    const pass = () => { walk(document.body); doTitle(); };
    // Hand the dictionary to components that translate whole sentences themselves.
    const publish = () => setLiveTranslator((t) => translate(c, t), want);

    async function loadCatalog() {
      if (catalog) return;
      catalogLoading ??= fetch("/i18n/catalog.json").then((r) => r.json()).then((list: string[]) => {
        catalog = compile(Object.fromEntries(list.map((s) => [s, s])));
      }).catch(() => { catalog = compile({}); });
      await catalogLoading;
    }

    async function getBrowserTranslator(): Promise<BrowserTranslator | null> {
      if (browserTr !== undefined) return browserTr;
      browserTr = null;
      const api = (globalThis as unknown as { Translator?: TranslatorApi }).Translator;
      if (!api) return null;
      try {
        const o = { sourceLanguage: "en", targetLanguage: lang };
        if ((await api.availability(o)) === "available") browserTr = await api.create(o);
      } catch { browserTr = null; }
      return browserTr;
    }

    function learn(got: Dict) {
      let added = 0;
      for (const [k, v] of Object.entries(got)) if (validTranslation(k, v)) { dict[k] = v; added++; }
      if (!added) return;
      c = compile(dict);
      writeCache(lang, Object.fromEntries(Object.entries(dict).filter(([k]) => !bundledKeys.has(k))));
      pass();
      publish();
    }

    async function flush() {
      flushTimer = undefined;
      if (stopped) return;
      await loadCatalog();
      for (const t of rawWanted) {
        const k = sourceKey(catalog!, t);
        if (k && !(k in dict) && !tried.has(k)) queue.add(k);
      }
      rawWanted.clear();
      if (!queue.size || Date.now() < pausedUntil) return;
      const batch = [...queue].slice(0, 150);
      batch.forEach((k) => { queue.delete(k); tried.add(k); });

      if (!aiOff) {
        try {
          const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, texts: batch }) });
          const j = r.ok ? ((await r.json()) as { translations?: Dict; available?: boolean }) : null;
          if (j && j.available !== false) learn(j.translations ?? {});
          else if (j) { aiOff = true; try { sessionStorage.setItem(AI_OFF, lang); } catch { /* ignore */ } }
          if (r.status === 429) { pausedUntil = Date.now() + 60_000; batch.forEach((k) => tried.delete(k)); }
          else if (!r.ok) aiOff = true;
        } catch { aiOff = true; }
      }
      if (aiOff) {
        const tr = await getBrowserTranslator();
        if (tr) {
          const got: Dict = {};
          for (const k of batch) {
            try { got[k] = await tr.translate(k); } catch { /* skip this one */ }
          }
          learn(got);
        }
      }
      if (queue.size && !stopped) flushTimer = window.setTimeout(flush, 300);
    }

    let bundledKeys = new Set<string>();
    let observer: MutationObserver | null = null;
    let titleObserver: MutationObserver | null = null;
    const failsafe = window.setTimeout(reveal, 2500);

    (async () => {
      if (isBundled(lang)) {
        try {
          const r = await fetch(`/i18n/${lang}.json`);
          if (r.ok) { const b = (await r.json()) as Dict; bundledKeys = new Set(Object.keys(b)); dict = { ...b }; }
        } catch { /* fall back to on-demand translation */ }
      }
      dict = { ...readCache(lang), ...dict };
      if (stopped) return;
      c = compile(dict);
      pass();
      publish();
      reveal();
      window.clearTimeout(failsafe);
      observer = new MutationObserver((records) => {
        for (const r of records) {
          if (r.type === "characterData") doText(r.target as Text);
          else if (r.type === "attributes") doAttr(r.target as Element, r.attributeName!);
          else r.addedNodes.forEach(walk);
        }
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      titleObserver = new MutationObserver(doTitle);
      titleObserver.observe(document.head, { subtree: true, childList: true, characterData: true });
    })().catch(reveal);

    return () => {
      stopped = true;
      setLiveTranslator(null, null);
      observer?.disconnect();
      titleObserver?.disconnect();
      window.clearTimeout(failsafe);
      if (flushTimer !== undefined) window.clearTimeout(flushTimer);
    };
  }, []);
  return null;
}
