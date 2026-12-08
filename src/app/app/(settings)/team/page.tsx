import { redirect } from "next/navigation";

// Team access is paused while each account has one workspace; old links land on Settings.
export default function TeamPage() {
  redirect("/app/settings");
}
