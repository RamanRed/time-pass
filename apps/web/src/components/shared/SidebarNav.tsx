import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Clock, Settings } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  homePath: string;
}

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "" },
  { label: "History", icon: Clock, path: "/history" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export function SidebarNav({ homePath }: SidebarNavProps) {
  const { pathname } = useLocation();

  return (
    <nav className="flex-1 space-y-1 px-4">
      {navItems.map((item) => {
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
