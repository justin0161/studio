import { redirect } from "next/navigation";

// Domains now live in the Hosting area, alongside each website's other hosting controls.
export default function DomainsPage() {
  redirect("/app/hosting");
}
