"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { defaultStyle, PRESETS, qrPayload, qrSvg, styleWarnings, type QrKind, type QrStyle } from "@/lib/apps/qr";

const KINDS: { kind: QrKind; label: string }[] = [
  { kind: "url", label: "Website link" },
  { kind: "text", label: "Text" },
  { kind: "email", label: "Email" },
  { kind: "phone", label: "Phone call" },
  { kind: "sms", label: "Text message" },
  { kind: "wifi", label: "Wi-Fi" },
];

const FIELDS: Record<string, { key: string; label: string; placeholder?: string; type?: string; textarea?: boolean }[]> = {
  url: [{ key: "url", label: "Web address", placeholder: "yourbusiness.co.uk/menu" }],
  text: [{ key: "text", label: "Text", placeholder: "Thanks for visiting!", textarea: true }],
  email: [{ key: "to", label: "Email address", placeholder: "hello@yourbusiness.co.uk", type: "email" }, { key: "subject", label: "Subject (optional)" }, { key: "body", label: "Message (optional)", textarea: true }],
  phone: [{ key: "phone", label: "Phone number", placeholder: "07700 900123", type: "tel" }],
  sms: [{ key: "phone", label: "Phone number", placeholder: "07700 900123", type: "tel" }, { key: "message", label: "Message (optional)", textarea: true }],
  wifi: [{ key: "ssid", label: "Network name" }, { key: "password", label: "Password" }],
};

const field = "w-full rounded-xl border border-black/[.12] bg-white px-3.5 text-[15px] outline-none transition focus:border-[#151420] focus:ring-4 focus:ring-black/[.06]";

export function QrTool() {
  const [kind, setKind] = useState<QrKind>("url");
  const [values, setValues] = useState<Record<string, string>>({ security: "WPA" });
  const [style, setStyle] = useState<QrStyle>(defaultStyle());
  const result = useMemo(() => qrPayload(kind, values), [kind, values]);
  const svg = useMemo(() => ("text" in result ? qrSvg(result.text, style, { idPrefix: "tool", px: 1024 }) : ""), [result, style]);
  const warnings = styleWarnings(style);

  const save = (name: string, blob: Blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const downloadPng = () => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1200; c.height = Math.round(1200 * (img.height / img.width || 1));
      const g = c.getContext("2d");
      if (!g) return;
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => b && save("qr-code.png", b), "image/png");
    };
    img.src = url;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="rounded-[24px] bg-[#f6f5f2] p-6 sm:p-8">
        <p className="text-[14px] font-semibold">What should it open?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.kind} type="button" onClick={() => setKind(k.kind)} aria-pressed={kind === k.kind}
              className={`h-10 rounded-full px-4 text-[14px] font-medium transition ${kind === k.kind ? "bg-[#151420] text-white" : "bg-white text-[#4a4658] ring-1 ring-black/[.08] hover:text-[#151420]"}`}>{k.label}</button>
          ))}
        </div>
        <div className="mt-6 space-y-4">
          {FIELDS[kind].map((f) => (
            <label key={f.key} className="block">
              <span className="mb-1.5 block text-[13.5px] font-medium text-[#4a4658]">{f.label}</span>
              {f.textarea
                ? <textarea rows={3} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} placeholder={f.placeholder} className={`${field} py-2.5`} />
                : <input type={f.type ?? "text"} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} placeholder={f.placeholder} className={`${field} h-11`} />}
            </label>
          ))}
          {kind === "wifi" && (
            <label className="block">
              <span className="mb-1.5 block text-[13.5px] font-medium text-[#4a4658]">Security</span>
              <select value={values.security ?? "WPA"} onChange={(e) => setValues({ ...values, security: e.target.value })} className={`${field} h-11`}>
                <option value="WPA">WPA or WPA2 (most networks)</option>
                <option value="WEP">WEP</option>
                <option value="nopass">No password</option>
              </select>
            </label>
          )}
        </div>
        <p className="mt-7 text-[14px] font-semibold">Style</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" onClick={() => setStyle({ ...defaultStyle(), ...p.style })}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[14px] font-medium text-[#4a4658] ring-1 ring-black/[.08] hover:text-[#151420]">
              <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: p.style.fg2 ? `linear-gradient(135deg, ${p.style.fg}, ${p.style.fg2})` : p.style.fg }} />{p.name}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-[13.5px] text-[#4a4658]">
          <label className="inline-flex items-center gap-2">Colour<input type="color" value={style.fg} onChange={(e) => setStyle({ ...style, fg: e.target.value, eye: e.target.value, fg2: "" })} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /></label>
          <label className="inline-flex items-center gap-2">Background<input type="color" value={style.bg === "transparent" ? "#ffffff" : style.bg} onChange={(e) => setStyle({ ...style, bg: e.target.value })} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /></label>
        </div>
      </div>

      <div className="flex flex-col items-center rounded-[24px] bg-white p-6 ring-1 ring-black/[.08] sm:p-8">
        <div className="flex aspect-square w-full max-w-[340px] items-center justify-center">
          {svg ? <div className="w-full [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="Your QR code" dangerouslySetInnerHTML={{ __html: svg }} />
            : <p className="px-6 text-center text-[15px] text-[#77748a]">{"error" in result ? result.error : ""}</p>}
        </div>
        {warnings.length > 0 && <p className="mt-3 text-center text-[13px] text-amber-700">{warnings[0]}</p>}
        <div className="mt-6 flex w-full flex-wrap justify-center gap-2">
          <button type="button" disabled={!svg} onClick={downloadPng} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#151420] px-5 text-[14.5px] font-semibold text-white transition hover:bg-[#2b2938] disabled:opacity-40"><Download className="size-4" />Download PNG</button>
          <button type="button" disabled={!svg} onClick={() => save("qr-code.svg", new Blob([svg], { type: "image/svg+xml" }))} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14.5px] font-semibold ring-1 ring-black/[.12] transition hover:bg-[#f6f5f2] disabled:opacity-40"><Download className="size-4" />Download SVG</button>
        </div>
        <p className="mt-4 text-center text-[12.5px] text-[#77748a]">Made in your browser. Nothing you type is sent to us. The code never expires.</p>
      </div>
    </div>
  );
}
