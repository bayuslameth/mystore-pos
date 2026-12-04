"use client";

import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Loader2,
  LogOut,
  Menu,
  UserCog,
} from "lucide-react";
import { getRoleLabel, ROLES, type UserRole } from "@/lib/auth/roles";

interface TopbarProps {
  userName: string;
  username: string;
  role: UserRole;
  onToggleSidebar: () => void;
}

const ROUTE_TITLES: Array<{ prefix: string; label: string }> = [
  { prefix: "/dashboard", label: "Dashboard" },
  { prefix: "/kasir", label: "Kasir / POS" },
  { prefix: "/kategori", label: "Kategori" },
  { prefix: "/produk", label: "Produk" },
  { prefix: "/transaksi/", label: "Detail Transaksi" },
  { prefix: "/transaksi", label: "Riwayat Transaksi" },
  { prefix: "/laporan", label: "Laporan Penjualan" },
  { prefix: "/pengguna", label: "Pengguna" },
  { prefix: "/profil", label: "Profil Saya" },
];

export function Topbar({
  userName,
  username,
  role,
  onToggleSidebar,
}: TopbarProps) {
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentTitle =
    ROUTE_TITLES.find(
      (r) => pathname === r.prefix || pathname.startsWith(r.prefix)
    )?.label ?? "Workspace";

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setSigningOut(true);
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <header className="app-topbar sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Buka menu navigasi"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm"
        >
          <span className="hidden font-medium text-slate-400 sm:inline">
            myStore POS
          </span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 sm:inline" />
          <span className="font-semibold tracking-tight text-slate-800">
            {currentTitle}
          </span>
        </nav>
      </div>

      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white py-1 pr-3 pl-1.5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-xs font-bold text-slate-900">{userName}</div>
            <div className="text-[11px] font-medium text-slate-500">
              {getRoleLabel(role)}
            </div>
          </div>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl"
          >
            <div className="border-b border-slate-100 px-3 py-2.5">
              <div className="truncate text-sm font-bold text-slate-900">
                {userName}
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate">@{username}</span>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    role === ROLES.ADMIN
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-sky-50 text-sky-700"
                  }`}
                >
                  {getRoleLabel(role)}
                </span>
              </div>
            </div>

            <div className="py-1">
              <Link
                href="/profil"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
              >
                <UserCog className="h-4 w-4 text-slate-400" />
                <span>Profil Saya</span>
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={signingOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                <span>{signingOut ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
