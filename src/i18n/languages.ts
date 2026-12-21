// Languages people can use Work Office App in. English is the source language; the
// BUNDLED languages ship with full translations; every other language is
// translated on demand (by Claude when live AI is on, or by the browser's own
// on-device translator where the browser has one).

export const LANG_COOKIE = "caspa_lang";
export const SOURCE_LANG = "en";

/** Fully translated languages that ship with the app. */
export const BUNDLED = ["es", "fr", "de", "pt", "ar", "zh", "ja"] as const;

/** Right-to-left scripts. */
export const RTL = ["ar", "he", "fa", "ur", "ps", "ckb", "ug", "yi", "sd", "dv"];

/** Every language offered in the picker (BCP 47 codes). */
export const LANGUAGES = [
  "en", "es", "fr", "de", "pt", "ar", "zh", "ja", "hi",
  "af", "am", "az", "be", "bg", "bn", "bs", "ca", "ceb", "ckb", "cs", "cy", "da", "el", "et", "eu",
  "fa", "fi", "fil", "ga", "gl", "gu", "ha", "he", "hr", "ht", "hu", "hy", "id", "ig", "is", "it",
  "jv", "ka", "kk", "km", "kn", "ko", "ky", "lb", "lo", "lt", "lv", "mg", "mi", "mk", "ml", "mn",
  "mr", "ms", "mt", "my", "nb", "ne", "nl", "ny", "om", "pa", "pl", "ps", "pt-PT", "ro", "ru", "rw",
  "si", "sk", "sl", "sm", "sn", "so", "sq", "sr", "st", "su", "sv", "sw", "ta", "te", "tg", "th",
  "ti", "tk", "tr", "uk", "ur", "uz", "vi", "xh", "yo", "zh-Hant", "zu",
] as const;

export const LANG_RE = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;

export function isLanguage(code: unknown): code is string {
  return typeof code === "string" && (LANGUAGES as readonly string[]).includes(code);
}
export function isBundled(code: string) {
  return (BUNDLED as readonly string[]).includes(code);
}
export function isRtl(code: string) {
  return RTL.includes(code.split("-")[0]);
}

/** "Español", "日本語"… in the language itself, plus the English name. */
export function languageNames(code: string): { native: string; english: string } {
  const of = (inLang: string) => {
    try { return new Intl.DisplayNames([inLang], { type: "language" }).of(code) ?? code; } catch { return code; }
  };
  const native = of(code);
  return { native: native.charAt(0).toLocaleUpperCase(code) + native.slice(1), english: of("en") };
}

/** Best supported language for a browser's preferences, or null. Only bundled ones are picked automatically. */
export function pickFromBrowser(prefs: readonly string[]): string | null {
  for (const p of prefs) {
    const [base, region] = p.split("-");
    const b = base.toLowerCase();
    if (b === "en") return "en";
    if (b === "zh" && region && /^(tw|hk|mo|hant)$/i.test(region)) continue;
    if (isBundled(b)) return b;
  }
  return null;
}

/**
 * Runs in <head> before the first paint: applies the saved language (or the
 * browser's, if it's one we ship), sets lang/dir and hides the page for a moment
 * so English doesn't flash before it's translated.
 */
export function bootScript() {
  return `(function(){try{if(/^\\/s\\//.test(location.pathname))return;var d=document,h=d.documentElement,m=d.cookie.match(/(?:^|; )${LANG_COOKIE}=([^;]+)/),l=m?decodeURIComponent(m[1]):"";
var L=${JSON.stringify(LANGUAGES)},B=${JSON.stringify(BUNDLED)},R=${JSON.stringify(RTL)};
if(!l){var n=navigator.languages||[navigator.language||"en"];for(var i=0;i<n.length;i++){var p=String(n[i]).split("-"),b=p[0].toLowerCase();if(b==="en")break;if(b==="zh"&&p[1]&&/^(tw|hk|mo|hant)$/i.test(p[1]))continue;if(B.indexOf(b)>=0){l=b;d.cookie="${LANG_COOKIE}="+b+";path=/;max-age=31536000;samesite=lax";break;}}}
if(!l||l==="en"||L.indexOf(l)<0)return;h.lang=l;if(R.indexOf(l.split("-")[0])>=0)h.dir="rtl";h.classList.add("i18n-pending");}catch(e){}})();`;
}
