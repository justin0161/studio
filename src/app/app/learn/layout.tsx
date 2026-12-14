import { redirect } from "next/navigation";
import { LEARN_ON } from "@/lib/features";

/** Learn is switched off for now (see lib/features): send visitors to Home. */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!LEARN_ON) redirect("/app");
  return children;
}
