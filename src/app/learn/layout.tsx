import { redirect } from "next/navigation";
import { LEARN_ON } from "@/lib/features";

/** The courses are switched off for now (see lib/features): send visitors to the homepage. */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!LEARN_ON) redirect("/");
  return children;
}
