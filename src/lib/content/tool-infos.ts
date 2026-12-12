import { TOOL_PAGES } from "./registry";

/** Name and one-line summary of every free tool, including the QR code generator, which has its own page. */
export const TOOL_INFOS: { slug: string; name: string; blurb: string }[] = [
  ...TOOL_PAGES.map((t) => ({ slug: t.slug, name: t.name, blurb: t.blurb })),
  { slug: "qr-code-generator", name: "QR code generator", blurb: "QR codes for your website, Wi-Fi, email, phone or texts. Download as PNG or SVG." },
];
