import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface RoleBadgeProps {
  label: string;
  icon: LucideIcon;
  color: string;
}

export function RoleBadge({ label, icon: Icon, color }: RoleBadgeProps) {
  return (
    <div className="px-6 py-4">
      <Badge className={cn("gap-1.5 px-3 py-1.5 text-white", color)}>
        <Icon className="h-3.5 w-3.5" />
        {label}
      </Badge>
    </div>
  );
}
