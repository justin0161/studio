import { describe, expect, it } from "vitest";
import { isDelivery, leadEmail, sendsEmail, validEmail } from "@/lib/mail/lead-email";
import { CHIPS, NEW_SITE_CHIP } from "@/lib/employees/chat";

describe("contact-form messages by email", () => {
  it("knows the three choices and which ones send email", () => {
    expect(["dashboard", "email", "both"].every(isDelivery)).toBe(true);
    expect(isDelivery("sms")).toBe(false);
    expect(sendsEmail("dashboard")).toBe(false);
    expect(sendsEmail("email") && sendsEmail("both")).toBe(true);
    expect(validEmail("jo@bakery.co.uk")).toBe(true);
    expect(validEmail("not an email")).toBe(false);
  });

  it("writes a safe email the owner can reply to", () => {
    const m = leadEmail({ site: "Rise Bakery", name: "Sam <script>", email: "sam@example.com", phone: "0113 496 0000", message: "Hi\nDo you deliver?", path: "/contact", inbox: "https://app.example/app/leads" });
    expect(m.subject).toBe("New enquiry from Sam <script> via Rise Bakery");
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("Sam &lt;script&gt;");
    expect(m.text).toContain("Do you deliver?");
    expect(m.text).toContain("Phone: 0113 496 0000");
    expect(m.replyTo).toBe("sam@example.com");
  });

  it("keeps line breaks out of the subject", () => {
    expect(leadEmail({ site: "A", name: "x\r\nBcc: evil@x.com", email: "bad", message: "m", inbox: "/" }).subject).not.toMatch(/[\r\n]/);
    expect(leadEmail({ site: "A", name: "x", email: "bad", message: "m", inbox: "/" }).replyTo).toBeUndefined();
  });

  it("puts Create a new website first in Maxxe's chat", () => {
    expect(CHIPS.maxxe[0]).toBe(NEW_SITE_CHIP);
  });
});
