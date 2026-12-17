import { STATUS_LABELS } from "@/lib/labels";

export function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{STATUS_LABELS[status] || status}</span>;
}
