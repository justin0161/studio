// Builds src/i18n/catalog.json: every piece of interface text in the app.
// The server only ever translates text that is in this list, so nobody can
// use the translation service for anything else.
// Run: node scripts/i18n-extract.mjs
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

const ROOT = new URL("..", import.meta.url).pathname;
const SRC = join(ROOT, "src");
// Customer website content (templates, industries, rendered sites) is the
// site owner's own words, so it is never translated by the app.
const SKIP = [/^lib\/content\//, /^lib\/tools\//, /^components\/tools\//, /^components\/marketing\/ArticleView/, /^app\/websites-for\//, /^app\/ai-team\//, /^app\/glossary\//, /^app\/blog\//, /^app\/tools\/\[slug\]\//, /^app\/press\/\[slug\]\//, /^app\/llms\.txt\//, /^lib\/site\//, /^components\/site\//, /^app\/s\//, /^app\/preview\//, /^app\/dev\//, /^app\/admin\//, /^lib\/admin\/prospect/, /^app\/api\/(?!helper)/, /^lib\/ai\//, /^lib\/http\//, /^lib\/supabase\//, /^lib\/config/, /^lib\/employees\/(prompts|work|social|chat-run)/, /^lib\/studio\/prompts/, /^lib\/employees\/portraits/, /^lib\/social\/(providers|crypto|store|compose)/, /^components\/employees\/social\/render/, /\.test\./];
const UI_PROPS = new Set(["placeholder", "title", "aria-label", "alt", "label", "hint", "description", "desc", "tip", "text", "message", "body", "heading", "subtitle", "cta", "empty", "name", "summary", "blurb", "tagline", "q", "a", "help", "error", "note", "action", "question", "answer", "intro", "steps", "pros"]);
const NOT_UI_PROPS = new Set(["className", "href", "src", "id", "key", "type", "rel", "target", "method", "name_attr", "variant", "size", "tone", "icon", "role", "autoComplete", "inputMode", "pattern", "accept", "htmlFor", "d", "viewBox", "fill", "stroke", "transform", "style", "kind", "slug", "path", "route", "mode", "lang", "dir", "status", "event", "value", "defaultValue", "as", "sizes", "media", "color", "hex", "font", "layout", "column", "field", "sort", "group", "category", "keywords", "match", "scope", "plan", "format", "words", "keywords", "tags", "aliases", "voice"]);

const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mts)$/.test(f)) files.push(p);
  }
})(SRC);

const looksLikeUi = (s) => {
  const t = s.trim();
  if (t.length < 2 || t.length > 600) return false;
  if (!/\p{L}{2}/u.test(t)) return false;
  if (/^[a-z0-9_.:/#@-]+$/.test(t)) return false; // ids, paths, tokens, class names
  if (/^(https?:|mailto:|tel:|\/|\.|#|--|@)/.test(t)) return false;
  if (/^[a-z][a-z0-9-]*(\s+[a-z0-9:/[\]().%-]+)+$/.test(t) && /(^|\s)(flex|grid|text-|bg-|px-|py-|p-|m[xytrbl]?-|w-|h-|size-|rounded|border|ring|gap-|items-|justify-|font-|leading-|tracking-|shadow|hidden|block|inline|absolute|relative|fixed|sticky|top-|left-|right-|bottom-|z-|opacity|transition|duration|hover:|focus|group|sm:|md:|lg:|min-|max-|overflow|truncate|shrink|grow|col-|row-|animate|cursor|select|pointer|aspect|object|whitespace|underline|uppercase)/.test(t)) return false;
  if (/^([a-z][a-z0-9]*-)[a-z0-9-]+(\s+\1[a-z0-9-]+)*$/.test(t)) return false; // css class lists such as "d3-coin-face d3-coin-back"
  if (/^[A-Z_]+$/.test(t)) return false;
  if (/^[A-Z][a-z]+\/[A-Za-z_]+$/.test(t)) return false; // time zones
  if (/^[A-Z][a-z]+(?:[A-Z][a-z]+)+$/.test(t)) return false; // schema.org types such as BarOrPub
  if (/^[(<]/.test(t)) return false; // media queries, markup
  if (/;\s*path=\//.test(t)) return false; // cookies
  if (!/\p{L}{3}/u.test(t.replace(/\{\d+\}/g, ""))) return false;
  if (/[{};]\s*$/.test(t) && /[:=]/.test(t)) return false; // css / code
  if (/^(select|insert|update|delete|with|create|alter)\s/i.test(t) && /\b(from|into|set|table)\b/i.test(t)) return false;
  if (/^[a-z]/.test(t) && !/\s/.test(t) && t.length < 25) return false; // single lowercase word = identifier
  return true;
};

const out = new Map();
const add = (s, file) => {
  const t = s.replace(/\s+/g, " ").trim();
  if (!looksLikeUi(t)) return;
  if (!out.has(t)) out.set(t, file);
};

function propName(node) {
  const p = node.parent;
  if (!p) return null;
  if (ts.isJsxAttribute(p)) return p.name.getText();
  if (ts.isJsxExpression(p) && p.parent && ts.isJsxAttribute(p.parent)) return p.parent.name.getText();
  if (ts.isPropertyAssignment(p) && p.initializer === node) return p.name.getText().replace(/["']/g, "");
  return null;
}

function insideNonUi(node) {
  for (let c = node, n = node.parent, depth = 0; n && depth < 6; c = n, n = n.parent, depth++) {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return true;
    if (ts.isCallExpression(n)) {
      const callee = n.expression.getText();
      if (/^(cn|clsx|require|import|fetch|redirect|revalidatePath|cookies|headers|console\.\w+|\w+\.(from|select|eq|neq|in|order|rpc|match|is|gte|lte|lt|gt|ilike|like|contains|or|filter|getAll|get|set|delete|has|startsWith|endsWith|includes|split|join|replace|replaceAll|test|exec|querySelector|querySelectorAll|getElementById|addEventListener|removeEventListener|setAttribute|getAttribute|removeAttribute|toggle|add|remove|push|createElement|getItem|setItem|removeItem|append|localeCompare|padStart|matchAll|search|indexOf|lastIndexOf|toLocaleString|toLocaleDateString|toLocaleTimeString)|new\s+\w+|z\.\w+|\w+\.(regex|url|email))$/.test(callee)) return true;
    }
    if (ts.isNewExpression(n)) return true;
    if (ts.isElementAccessExpression(n)) return true;
    if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(n.operatorToken.kind)) return true;
    // Only the case label itself is code; the statements inside a case can say things.
    if (ts.isCaseClause(n) && n.expression === c) return true;
    if (ts.isTypeNode(n) || ts.isLiteralTypeNode(n)) return true;
    if (ts.isJsxAttribute(n)) return NOT_UI_PROPS.has(n.name.getText());
    if (ts.isPropertyAssignment(n) && NOT_UI_PROPS.has(n.name.getText().replace(/["']/g, ""))) return true;
  }
  return false;
}

for (const file of files) {
  const rel = relative(SRC, file);
  if (SKIP.some((r) => r.test(rel))) continue;
  const code = readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      // JSX text with entities decoded the way React renders them
      add(node.getText().replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&rsquo;/g, "’").replace(/&lsquo;/g, "‘").replace(/&ldquo;/g, "“").replace(/&rdquo;/g, "”").replace(/&middot;/g, "·").replace(/&nbsp;/g, " ").replace(/&hellip;/g, "…").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&times;/g, "×").replace(/&rarr;/g, "→").replace(/&larr;/g, "←").replace(/&lt;/g, "<").replace(/&gt;/g, ">"), rel);
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const prop = propName(node);
      if (prop && UI_PROPS.has(prop)) add(node.text, rel);
      else if (!insideNonUi(node) && /\s/.test(node.text.trim()) || (!insideNonUi(node) && /^[A-Z]/.test(node.text))) add(node.text, rel);
    } else if (ts.isTemplateExpression(node) && !insideNonUi(node)) {
      // `${n} to go` becomes the pattern "{0} to go"
      let s = node.head.text;
      node.templateSpans.forEach((span, i) => { s += `{${i}}` + span.literal.text; });
      if (/\p{L}{2}/u.test(s.replace(/\{\d+\}/g, "")) && /\s/.test(s) && !/^[{}0-9\s/._-]*$/.test(s)) add(s, rel);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

const list = [...out.keys()].sort();
mkdirSync(join(SRC, "i18n"), { recursive: true });
const json = JSON.stringify(list, null, 0).replace(/","/g, '",\n"') + "\n";
writeFileSync(join(SRC, "i18n", "catalog.json"), json);
mkdirSync(join(ROOT, "public", "i18n"), { recursive: true });
writeFileSync(join(ROOT, "public", "i18n", "catalog.json"), json);
console.log(`${list.length} strings, ${list.reduce((n, s) => n + s.split(/\s+/).length, 0)} words`);
