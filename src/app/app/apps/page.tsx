import { redirect } from "next/navigation";

/** The app store became the AI employees: each one runs one or two of the apps. */
export default function AppStorePage() {
  redirect("/app/staff");
}
