import { Check } from "lucide-react";
import type { RemittanceProfile } from "../schemas/remittance-profile.schema";

export default function RemittanceStatus({ item, showCheck = false, compact = false }: {
  item: RemittanceProfile; showCheck?: boolean; compact?: boolean;
}) {
  const tone = ["closed", "completed", "approved"].includes(item.status.code) ? "bg-success-50 text-neutral-800" :
    ["failed", "cancelled", "canceled"].includes(item.status.code) ? "bg-neutral-100 text-neutral-800" : "bg-secondary-50 text-secondary-600";
  return <span className={"inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 whitespace-nowrap " +
    (compact ? "text-mobile-caption " : "min-w-32 text-desktop-label-m ") + tone}>
    {showCheck && ["closed", "completed", "approved"].includes(item.status.code) && <Check size={14} className="text-success" aria-hidden="true" />}
    {item.status.title || "در حال بررسی"}
  </span>;
}
