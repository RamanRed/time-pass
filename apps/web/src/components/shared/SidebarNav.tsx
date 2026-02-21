import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Clock, Settings, Video, ClipboardList, CalendarHeart } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@vox/shared-types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  icon: LucideIcon;
  path: string;
  roles?: Role[];
}

interface SidebarNavProps {
  homePath: string;
  role?: Role;
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "" },
  { label: "Appointments", icon: Video, path: "/appointments", roles: ["DOCTOR"] },
  { label: "Patient Records", icon: ClipboardList, path: "/history" },
  { label: "Follow-Ups", icon: CalendarHeart, path: "/follow-ups" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export function SidebarNav({ homePath, role }: SidebarNavProps) {
  const { pathname } = useLocation();

  const items = navItems.filter(
    (item) => !item.roles || (role && item.roles.includes(role))
  );

  return (
    <nav className="flex-1 space-y-1 px-4">
      {items.map((item) => {
        const to = homePath + item.path;
        const isActive = item.path === ""
          ? pathname === homePath
          : pathname.startsWith(to);

        return (
          <Link
            key={item.label}
            to={to}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "w-full justify-start gap-3",
              isActive
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
