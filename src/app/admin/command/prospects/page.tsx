import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { appHref } from "@/lib/domains";
import { AI_TEAM_PLAN, TEAM } from "@/lib/employees/roster";
import { prospectAccess } from "./actions";
import { ProspectTool } from "./ProspectTool";

export const metadata: Metadata = { title: "Prospect reports", robots: { index: false, follow: false } };

export default async function ProspectsPage() {
  if (!(await prospectAccess())) notFound();
  const h = await headers();
  const signup = appHref("/signup");
  const signupUrl = signup.startsWith("/") ? `https://${h.get("host") ?? ""}${signup}` : signup;
  const team = Object.fromEntries(TEAM.map((m) => [m.id, { name: m.name, title: m.title, color: m.colors.rim }]));
  return <ProspectTool signupUrl={signupUrl} teamPlan={AI_TEAM_PLAN} team={team} />;
}
