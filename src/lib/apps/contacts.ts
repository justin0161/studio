// Contacts: one list of everyone who has been in touch through any app.
export const STAGES = {
  new: { label: "New", tone: "bg-accent-soft text-accent-ink", dot: "#5b4cff" },
  contacted: { label: "Contacted", tone: "bg-[#e0f2fe] text-[#0369a1] dark:bg-[#0c2a3d] dark:text-[#7dd3fc]", dot: "#0ea5e9" },
  customer: { label: "Customer", tone: "bg-good-soft text-good", dot: "#10b981" },
  vip: { label: "VIP", tone: "bg-warn-soft text-warn", dot: "#f59e0b" },
  lost: { label: "Not interested", tone: "bg-soft text-ink-3", dot: "#a1a1aa" },
} as const;
export type Stage = keyof typeof STAGES;
export const isStage = (v: unknown): v is Stage => typeof v === "string" && v in STAGES;

export const SOURCE_LABEL: Record<string, string> = { enquiry: "Enquiry", booking: "Booking", review: "Review", signup: "Email signup", order: "Order", rsvp: "Event RSVP", listing: "Directory listing", waitlist: "Waitlist", manual: "Added by you" };

export function cleanTag(t: string) {
  return t.trim().replace(/\s+/g, " ").slice(0, 40);
}

/** Turns rows into a CSV file, quoting every cell so commas and quotes survive. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map((c) => {
    let v = c == null ? "" : String(c);
    if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`; // stop spreadsheets treating text as a formula
    return `"${v.replace(/"/g, '""')}"`;
  }).join(",")).join("\r\n");
}
