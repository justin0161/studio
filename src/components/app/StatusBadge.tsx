import { Badge } from "@/components/ui";

export function StatusBadge({ status }: { status: string }) {
  if (status === "published") return <Badge tone="good" dot>Live</Badge>;
  if (status === "archived") return <Badge tone="neutral">Archived</Badge>;
  return <Badge tone="warn" dot>Draft</Badge>;
}
