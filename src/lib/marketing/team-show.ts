// How each AI teammate is introduced on the public website: what they do, in a few words,
// and the icon that goes with it. Keep "does" short (about 19 letters at most): on the
// homepage it has to fit on one line on a phone. Order is the order they're shown in.
import {
  CalendarCheck, FileText, MousePointerClick, Globe, House, Mail, MessageCircle, PenLine, Search, Star, TrendingUp, Users, type LucideIcon,
} from "lucide-react";
import type { MemberId } from "@/lib/employees/roster";

export const SHOW: { id: MemberId; name: string; job: string; does: string; icon: LucideIcon }[] = [
  { id: "maxxe", name: "Maxxe", job: "Web Designer", does: "builds your website", icon: Globe },
  { id: "pip", name: "Pip", job: "Bookings Manager", does: "takes your bookings", icon: CalendarCheck },
  { id: "millie", name: "Millie", job: "Reviews Manager", does: "gets you reviews", icon: Star },
  { id: "ace", name: "Ace", job: "SEO Specialist", does: "gets you on Google", icon: Search },
  { id: "scout", name: "Scout", job: "Marketing Expert", does: "finds you customers", icon: TrendingUp },
  { id: "penny", name: "Penny", job: "Email Marketer", does: "writes your emails", icon: Mail },
  { id: "dot", name: "Dot", job: "Receptionist", does: "never misses a call", icon: MessageCircle },
  { id: "ziggy", name: "Ziggy", job: "Content Writer", does: "writes your posts", icon: PenLine },
  { id: "quinn", name: "Quinn", job: "Quotes Manager", does: "sends your quotes", icon: FileText },
  { id: "poppy", name: "Poppy", job: "Popups Manager", does: "wins you leads", icon: MousePointerClick },
  { id: "bruno", name: "Bruno", job: "Office Manager", does: "chases your leads", icon: Users },
  { id: "caspa", name: "Morgan", job: "Listings Manager", does: "lists your homes", icon: House },
];

export const showFor = (id: MemberId) => SHOW.find((s) => s.id === id)!;
