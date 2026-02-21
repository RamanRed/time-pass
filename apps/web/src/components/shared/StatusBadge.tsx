import type { PatientStatus } from "@vox/shared-types";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  PatientStatus,
  { label: string; className: string }
> = {
  WAITING: {
    label: "Waiting",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  EMERGENCY: {
    label: "Emergency",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  IN_CONSULT: {
    label: "In Consult",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  UNDER_TREATMENT: {
    label: "Under Treatment",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  CURED: {
    label: "Cured",
    className: "bg-green-50 text-green-700 border-green-200",
  },
};

interface StatusBadgeProps {
  status: PatientStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        config.className
      )}
    >
      {config.label}
    </span>
  );
}
