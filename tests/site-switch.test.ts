import { describe, expect, it } from "vitest";
import { SITE_COOKIE, pathAfterSwitch } from "@/lib/site-switch";

describe("switching website", () => {
  it("stays on the same section for pages that follow the current website", () => {
    for (const p of ["/app", "/app/leads", "/app/analytics", "/app/apps", "/app/apps/bookings", "/app/workflows", "/app/workflows/new", "/app/employees", "/app/employees/enquiry", "/app/settings"]) {
      expect(pathAfterSwitch(p)).toBe(p);
    }
  });

  it("leaves pages about one website by id for their section", () => {
    expect(pathAfterSwitch("/app/apps/bookings/2b1c0d7e-0000-4000-8000-000000000000")).toBe("/app/apps/bookings");
    expect(pathAfterSwitch("/app/workflows/2b1c0d7e-0000-4000-8000-000000000000/abc123")).toBe("/app/workflows");
    expect(pathAfterSwitch("/app/hosting/2b1c0d7e-0000-4000-8000-000000000000")).toBe("/app/hosting");
  });

  it("opens the dashboard from the website list, the create screen and outside the app", () => {
    expect(pathAfterSwitch("/app/sites")).toBe("/app");
    expect(pathAfterSwitch("/app/create")).toBe("/app");
    expect(pathAfterSwitch("/app/edit/x")).toBe("/app/website");
    expect(pathAfterSwitch("/app/leads/?filter=unread")).toBe("/app/leads");
  });

  it("uses a fixed cookie name", () => {
    expect(SITE_COOKIE).toBe("caspa_site");
  });
});
