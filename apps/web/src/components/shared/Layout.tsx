import { Outlet } from "react-router-dom";
import { useAuthStore } from "@/store";
import { Sidebar } from "./Sidebar";

export function Layout() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto bg-gray-50 p-8">
        <Outlet />
      </main>
    </div>
  );
}
