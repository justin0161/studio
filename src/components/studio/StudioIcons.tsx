import { BadgeCheck, BookOpen, Briefcase, Clapperboard, ContactRound, Contrast, FileText, Globe, ImageIcon, Lightbulb, Link2, Mail, Megaphone, MessageCircleReply, MessagesSquare, PenTool, QrCode, Quote, Receipt, Search, ShoppingBag, Sparkles, Tags, type LucideIcon } from "lucide-react";

/** The picture for each Studio tool. */
export const STUDIO_ICON: Record<string, LucideIcon> = {
  images: ImageIcon, video: Clapperboard, posts: Sparkles, logo: PenTool, card: ContactRound, qr: QrCode,
  quote: Receipt, job: Briefcase, blog: BookOpen, faq: MessagesSquare, product: ShoppingBag, reply: MessageCircleReply,
  email: Mail, ads: Megaphone, describe: FileText, slogan: Quote,
  plan: BadgeCheck, ideas: Lightbulb, names: Tags, domain: Globe,
  serp: Search, plain: FileText, schema: BadgeCheck, utm: Link2, contrast: Contrast,
};
