import { Badge } from "@/components/ui";
import { OnlineTag } from "@/components/app/OnlineTag";

export function StatusBadge({ status }: { status: string }) {
  if (status === "archived") return <Badge tone="neutral">Archived</Badge>;
  return <OnlineTag online={status === "published"} />;
}
