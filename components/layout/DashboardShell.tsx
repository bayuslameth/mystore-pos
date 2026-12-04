"use client";

import { useState } from "react";
import type { UserRole } from "@/lib/auth/roles";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface DashboardShellProps {
  user: {
    userId: number;
    name: string;
    username: string;
    role: UserRole;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50/80 text-slate-900">
      <Sidebar
        role={user.role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-content-wrapper flex min-w-0 flex-1 flex-col lg:pl-64">
        <Topbar
          userName={user.name}
          username={user.username}
          role={user.role}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
        <main className="page-content flex-1 p-4 sm:p-6">{children}</main>
        <footer className="app-footer flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-6 py-3.5 text-xs text-slate-500">
          <span>&copy; {new Date().getFullYear()} myStore Web POS</span>
          <span>Sistem Kasir &amp; Inventori Toko</span>
        </footer>
      </div>
    </div>
  );
}
