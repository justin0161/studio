// Where each teammate works in the app. Shared by the server and the browser.
import type { MemberId } from "./roster";

export const DESK: Partial<Record<MemberId, string>> = {
  pip: "/app/employees/enquiry", millie: "/app/employees/review", ziggy: "/app/employees/social", penny: "/app/employees/email",
  caspa: "/app/morgan", dot: "/app/employees/reception", ace: "/app/employees/ads", bruno: "/app/workflows", maxxe: "/app/website",
};

/** Where a teammate works (their desk), for links to them. */
export const deskFor = (id: MemberId) => DESK[id] ?? "/app/employees";

/** Where to chat with a teammate: the chat at the top of their page (Ziggy's is in his calendar). */
export const chatFor = (id: MemberId) => (id === "ziggy" ? "/app/employees/social?tab=plan#chat" : `${deskFor(id)}#chat`);
