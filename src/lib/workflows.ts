// Workflows: the friendly face of the Automations app. A workflow is "when this happens on your
// website, do these steps". Each one is saved as an automation rule on a website and carried out
// by the database the moment the event happens (private.run_automations), even when nobody is
// logged in. This file has no server code, so the builder and the tests can use it.
import { STAGES, type Stage } from "./apps/contacts";
import { ACTIONS, ACTIONS_FOR, TRIGGERS, describeCondition, webhookService, type Action, type ActionType, type Rule, type Trigger } from "./apps/automations";

export { ACTIONS, ACTIONS_FOR, TRIGGERS };
export type { Action, ActionType, Rule, Trigger };

/** The app a trigger comes from (the contact form is built into every website). */
export const TRIGGER_APP: Record<Trigger, string | null> = { enquiry: null, booking: "bookings", review: "reviews", signup: "signups", order: "store", rsvp: "events", listing: "directory", waitlist: "saas" };

/** Plain words for each step, as a short button label and as part of a sentence. */
export const STEP_LABEL: Record<ActionType, { title: string; hint: string }> = {
  tag: { title: "Add a tag", hint: "Label the person in Contacts, like Lead or Fan." },
  stage: { title: "Move to a stage", hint: "Track where they are: New, Contacted, Customer, VIP." },
  approve_review: { title: "Publish the review", hint: "Show it on your website straight away." },
  confirm_booking: { title: "Confirm the booking", hint: "No need to confirm each one by hand." },
  webhook: { title: "Send a message to another app", hint: "Slack, Discord, Teams, Google Chat, Zapier, Make and more." },
};

/** Every app a workflow needs on its website: Automations, where the event comes from, and what the steps change. */
export function appsNeeded(r: { trigger: Trigger; actions: Action[] }): string[] {
  const need = new Set<string>(["automations"]);
  const t = TRIGGER_APP[r.trigger];
  if (t) need.add(t);
  for (const a of r.actions) {
    const n = ACTIONS[a.type]?.needs;
    if (n) need.add(n);
  }
  // Tags and stages live on contacts, so Contacts must be there to keep them.
  return [...need];
}

export function stepSentence(a: Action): string {
  if (a.type === "tag") return a.value ? `tag them "${a.value}"` : "tag them";
  if (a.type === "stage") return a.value ? `move them to ${STAGES[a.value as Stage]?.label ?? a.value}` : "move them to a stage";
  if (a.type === "webhook") return a.value ? `send the details to ${webhookService(a.value)}` : "send the details to another app";
  if (a.type === "approve_review") return "publish the review";
  return "confirm the booking";
}

/** "When someone books an appointment for Haircut, confirm the booking and move them to Customer." */
export function describeWorkflow(r: Pick<Rule, "trigger" | "condition" | "actions">): string {
  const when = TRIGGERS[r.trigger].label.replace(/^Someone/, "someone");
  const cond = describeCondition(r as Rule);
  const steps = r.actions.map(stepSentence);
  const list = steps.length <= 1 ? steps.join("") : `${steps.slice(0, -1).join(", ")} and ${steps[steps.length - 1]}`;
  return `When ${when}${cond ? ` ${cond}` : ""}, ${list || "do nothing yet"}.`;
}

/** What's wrong with a workflow before it can be saved, in plain words (empty when it's ready). */
export function workflowProblems(r: Pick<Rule, "trigger" | "actions">): string[] {
  const out: string[] = [];
  if (!r.actions.length) out.push("Add at least one step.");
  for (const a of r.actions) {
    if (!ACTIONS_FOR[r.trigger].includes(a.type)) out.push(`"${STEP_LABEL[a.type].title}" doesn't work with this starting point.`);
    if (a.type === "tag" && !a.value.trim()) out.push("Type a tag name.");
    if (a.type === "stage" && !a.value) out.push("Choose a stage.");
    if (a.type === "webhook" && !a.value.trim()) out.push("Paste the address from Slack, Discord, Zapier or another app, or remove that step.");
  }
  return [...new Set(out)];
}

export type WorkflowTemplate = {
  id: string;
  title: string;
  text: string;
  rule: Omit<Rule, "id" | "enabled">;
};

/** Ready-made workflows. Each one only uses steps Caspa Studio really carries out today. */
export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  { id: "enquiry-lead", title: "Never lose track of an enquiry",
    text: "Everyone who fills in your contact form is saved as a Lead in Contacts, ready for you to follow up.",
    rule: { name: "New enquiries become leads", trigger: "enquiry", condition: {}, actions: [{ type: "tag", value: "Lead" }, { type: "stage", value: "new" }] } },
  { id: "enquiry-ping", title: "Tell your team about every enquiry",
    text: "Post each new enquiry to Slack, Teams, Discord or Google Chat, so someone replies fast.",
    rule: { name: "Enquiry alerts", trigger: "enquiry", condition: {}, actions: [{ type: "tag", value: "Lead" }, { type: "webhook", value: "" }] } },
  { id: "booking-customer", title: "Confirm bookings and mark people as customers",
    text: "Every booking is confirmed straight away and the person moves to Customer in Contacts.",
    rule: { name: "Bookings become customers", trigger: "booking", condition: {}, actions: [{ type: "confirm_booking", value: "" }, { type: "stage", value: "customer" }] } },
  { id: "review-fans", title: "Publish great reviews and thank your fans",
    text: "4 and 5 star reviews go live on your website and the reviewer is tagged Fan.",
    rule: { name: "Happy reviewers", trigger: "review", condition: { minRating: 4 }, actions: [{ type: "approve_review", value: "" }, { type: "tag", value: "Fan" }] } },
  { id: "review-rescue", title: "Catch unhappy customers early",
    text: "1 and 2 star reviews stay private and the person is flagged so you can put things right.",
    rule: { name: "Unhappy reviewers", trigger: "review", condition: { maxRating: 2 }, actions: [{ type: "tag", value: "Needs follow-up" }, { type: "stage", value: "contacted" }] } },
  { id: "signup-subscriber", title: "Grow your email list",
    text: "New subscribers are tagged in Contacts. Add a step to pass them to Mailchimp or another tool through Zapier or Make.",
    rule: { name: "New subscribers", trigger: "signup", condition: {}, actions: [{ type: "tag", value: "Subscriber" }] } },
  { id: "order-customer", title: "Turn buyers into customers",
    text: "Everyone who orders becomes a Customer, tagged so you can thank them and invite them back.",
    rule: { name: "Orders become customers", trigger: "order", condition: {}, actions: [{ type: "stage", value: "customer" }, { type: "tag", value: "Bought online" }] } },
  { id: "order-ping", title: "Get an alert for every order",
    text: "Post each new order to your team chat, or send it to Google Sheets through Zapier or Make.",
    rule: { name: "Order alerts", trigger: "order", condition: {}, actions: [{ type: "webhook", value: "" }] } },
  { id: "rsvp-guest", title: "Build your event guest list",
    text: "Everyone who RSVPs is tagged Event guest in Contacts, so you can invite them next time.",
    rule: { name: "Event guests", trigger: "rsvp", condition: {}, actions: [{ type: "tag", value: "Event guest" }] } },
  { id: "waitlist-tool", title: "Send waitlist signups to your email tool",
    text: "Tag each waitlist signup and pass them to your email tool through Zapier or Make.",
    rule: { name: "Waitlist signups", trigger: "waitlist", condition: {}, actions: [{ type: "tag", value: "Waitlist" }, { type: "webhook", value: "" }] } },
];

export const templateById = (id: string | undefined) => WORKFLOW_TEMPLATES.find((t) => t.id === id);
