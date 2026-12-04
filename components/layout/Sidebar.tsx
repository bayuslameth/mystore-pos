"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Store,
  Tags,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { ROLES, type UserRole } from "@/lib/auth/roles";

interface SidebarProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: readonly UserRole[];
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const MENU_SECTIONS: MenuSection[] = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: [ROLES.ADMIN],
      },
      {
        label: "Kasir",
        href: "/kasir",
        icon: ShoppingCart,
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
  {
    title: "Data Master",
    items: [
      {
        label: "Kategori",
        href: "/kategori",
        icon: Tags,
        roles: [ROLES.ADMIN],
      },
      {
        label: "Produk",
        href: "/produk",
        icon: Package,
        roles: [ROLES.ADMIN],
      },
    ],
  },
  {
    title: "Transaksi",
    items: [
      {
        label: "Riwayat Transaksi",
        href: "/transaksi",
        icon: ReceiptText,
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
  {
    title: "Laporan",
    items: [
      {
        label: "Laporan Penjualan",
        href: "/laporan",
        icon: BarChart3,
        roles: [ROLES.ADMIN],
      },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      {
        label: "Pengguna",
        href: "/pengguna",
        icon: Users,
        roles: [ROLES.ADMIN],
      },
      {
        label: "Profil Saya",
        href: "/profil",
        icon: UserCog,
        roles: [ROLES.ADMIN, ROLES.KASIR],
      },
    ],
  },
];

export function Sidebar({ role, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`app-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/80 bg-slate-950 text-slate-300 transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-5">
          <Link
            href={role === ROLES.ADMIN ? "/dashboard" : "/kasir"}
            onClick={onClose}
            className="flex items-center gap-2.5 text-white no-underline"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-white">
                myStore POS
              </span>
              <span className="block text-[10px] font-medium text-slate-400">
                Retail Workspace
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-5"
          aria-label="Menu Navigasi"
        >
          {MENU_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) =>
              item.roles.includes(role)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title}>
                <div className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  {section.title}
                </div>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "text-slate-300 hover:bg-slate-900 hover:text-white"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-slate-400 group-hover:text-emerald-400"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl bg-slate-900/80 px-3 py-2.5 text-xs text-slate-400">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Sistem Aktif
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Tekan <kbd className="rounded bg-slate-800 px-1 text-slate-300">F2</kbd> di Kasir untuk scan cepat.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
