import { describe, expect, it } from "vitest";
import { normalizeRule } from "@/lib/apps/automations";
import { ACTIONS_FOR, WORKFLOW_TEMPLATES, appsNeeded, describeWorkflow, workflowProblems } from "@/lib/workflows";

describe("workflows", () => {
  it("describes a workflow in plain English", () => {
    expect(describeWorkflow({ trigger: "booking", condition: {}, actions: [{ type: "confirm_booking", value: "" }, { type: "stage", value: "customer" }] }))
      .toBe("When someone books an appointment, confirm the booking and move them to Customer.");
    expect(describeWorkflow({ trigger: "review", condition: { minRating: 4 }, actions: [{ type: "approve_review", value: "" }, { type: "tag", value: "Fan" }, { type: "webhook", value: "https://hooks.slack.com/services/x" }] }))
      .toBe('When someone leaves a review rated 4 stars or more, publish the review, tag them "Fan" and send the details to Slack.');
  });

  it("lists the apps a workflow needs", () => {
    expect(appsNeeded({ trigger: "enquiry", actions: [{ type: "webhook", value: "" }] })).toEqual(["automations"]);
    expect(appsNeeded({ trigger: "booking", actions: [{ type: "tag", value: "x" }] }).sort()).toEqual(["automations", "bookings", "contacts"]);
  });

  it("explains what's missing before saving", () => {
    expect(workflowProblems({ trigger: "enquiry", actions: [] })).toEqual(["Add at least one step."]);
    expect(workflowProblems({ trigger: "enquiry", actions: [{ type: "tag", value: " " }] })).toEqual(["Type a tag name."]);
    expect(workflowProblems({ trigger: "enquiry", actions: [{ type: "approve_review", value: "" }] }).length).toBe(1);
  });

  it("only offers templates that work as they are or just need a webhook address", () => {
    for (const t of WORKFLOW_TEMPLATES) {
      for (const a of t.rule.actions) expect(ACTIONS_FOR[t.rule.trigger], t.id).toContain(a.type);
      const filled = { ...t.rule, actions: t.rule.actions.map((a) => (a.type === "webhook" ? { ...a, value: "https://hooks.zapier.com/hooks/catch/1/abc" } : a)) };
      expect(workflowProblems(filled), t.id).toEqual([]);
      const r = normalizeRule({ id: "abcd1234", enabled: true, ...filled });
      expect(r?.actions.length, t.id).toBe(t.rule.actions.length);
    }
  });
});
