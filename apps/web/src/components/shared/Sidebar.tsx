import { useNavigate } from "react-router-dom";
import { ClipboardPlus, Stethoscope, User } from "lucide-react";
import type { UserPublic } from "@vox/shared-types";
import { useAuthStore } from "@/store";
import { Logo } from "./Logo";
import { RoleBadge } from "./RoleBadge";
import { SidebarNav } from "./SidebarNav";
import { UserMenu } from "./UserMenu";

const roleConfig = {
  NURSE: { label: "Nurse", icon: ClipboardPlus, home: "/nurse", color: "bg-teal-600 hover:bg-teal-600" },
  DOCTOR: { label: "Doctor", icon: Stethoscope, home: "/doctor", color: "bg-blue-600 hover:bg-blue-600" },
  PATIENT: { label: "Patient", icon: User, home: "/patient", color: "bg-emerald-600 hover:bg-emerald-600" },
} as const;

interface SidebarProps {
  user: UserPublic;
}

export function Sidebar({ user }: SidebarProps) {
  const navigate = useNavigate();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const config = roleConfig[user.role];

  const handleLogout = () => {
    clearAuth();
    navigate("/signin", { replace: true });
  };

  return (
    <aside className="flex w-64 flex-col border-r bg-card">
      <Logo />
      <RoleBadge label={config.label} icon={config.icon} color={config.color} />
      <SidebarNav homePath={config.home} />
      <UserMenu name={user.name} email={user.email} onLogout={handleLogout} />
    </aside>
  );
}
