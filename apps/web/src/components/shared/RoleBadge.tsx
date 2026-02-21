import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoleBadgeProps {
  label: string;
  icon: LucideIcon;
  color: string;
}

export function RoleBadge({ label, icon: Icon, color }: RoleBadgeProps) {
  return (
    <div className="px-5 pb-1">
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white",
          color
        )}
      >
        <Icon className="h-3 w-3" />
        {label}
      </div>
    </div>
  );
}
