import { Link } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  homePath: string;
}

export function SidebarNav({ homePath }: SidebarNavProps) {
  return (
    <nav className="flex-1 px-4">
      <Link
        to={homePath}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
        )}
      >
        <LayoutDashboard className="h-4 w-4" />
        Dashboard
      </Link>
    </nav>
  );
}
