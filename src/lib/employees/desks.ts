// Where each teammate works in the app. Shared by the server and the browser.
import type { MemberId } from "./roster";

export const DESK: Partial<Record<MemberId, string>> = {
  pip: "/app/employees/enquiry", millie: "/app/employees/review", ziggy: "/app/employees/social", penny: "/app/employees/email",
  caspa: "/app/ghozio", dot: "/app/employees/reception", ace: "/app/employees/ads", bruno: "/app/workflows", maxxe: "/app/website",
};

/** Where a teammate works (their desk), for links to them. */
export const deskFor = (id: MemberId) => DESK[id] ?? "/app/employees";
