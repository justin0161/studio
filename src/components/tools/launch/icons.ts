import { BookOpenCheck, Bot, ClipboardList, Code2, Contrast, CreditCard, FileText, Globe, Lightbulb, Link2, Megaphone, PenTool, QrCode, Search, Tag, ScanSearch, type LucideIcon } from "lucide-react";

/** One icon per free tool, used by the Launch Centre and every tool page. */
export const TOOL_ICONS: Record<string, LucideIcon> = {
  "business-ideas-generator": Lightbulb,
  "business-plan-generator": ClipboardList,
  "business-name-generator": Tag,
  "ai-business-name-generator": Bot,
  "slogan-generator": Megaphone,
  "logo-maker": PenTool,
  "business-card-maker": CreditCard,
  "website-name-generator": Globe,
  "domain-name-checker": Search,
  "business-description-generator": FileText,
  "google-search-preview": ScanSearch,
  "local-business-schema-generator": Code2,
  "plain-english-checker": BookOpenCheck,
  "colour-contrast-checker": Contrast,
  "qr-code-generator": QrCode,
  "utm-link-builder": Link2,
};
