import { redirect } from "next/navigation";

// Team invitations are paused for now, so invite links open the dashboard.
export default function InvitePage() {
  redirect("/app");
}
