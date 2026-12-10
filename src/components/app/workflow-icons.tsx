import { BadgeCheck, CalendarCheck, Hourglass, Inbox, MailPlus, MapPin, Send, ShoppingBag, Star, Tag, Ticket, UserRoundCheck, type LucideIcon } from "lucide-react";
import type { ActionType, Trigger } from "@/lib/workflows";

export const TRIGGER_ICON: Record<Trigger, LucideIcon> = {
  enquiry: Inbox, booking: CalendarCheck, review: Star, signup: MailPlus, order: ShoppingBag, rsvp: Ticket, listing: MapPin, waitlist: Hourglass,
};
export const STEP_ICON: Record<ActionType, LucideIcon> = {
  tag: Tag, stage: UserRoundCheck, approve_review: BadgeCheck, confirm_booking: CalendarCheck, webhook: Send,
};
