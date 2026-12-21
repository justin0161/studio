import { redirect } from "next/navigation";
import { POINTS_ON } from "@/lib/features";

/** Work Office Points is switched off for now (see lib/features): send visitors to Home. */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!POINTS_ON) redirect("/app");
  return children;
}
