import Link from "next/link";
import {
  ArrowRight,
  History,
  Moon,
  ShoppingCart,
  Store,
  Wallet,
} from "lucide-react";
import type { CashierDashboardData } from "@/lib/services/dashboard.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";
import type { AuthenticatedUser } from "@/lib/auth/guards";

interface CashierDashboardProps {
  data: CashierDashboardData;
  user: AuthenticatedUser;
}

export function CashierDashboard({ data, user }: CashierDashboardProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
          Dashboard
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Selamat datang,{" "}
          <span className="font-semibold text-slate-800">{user.name}</span>{" "}
          <span className="ml-1 inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
            Kasir
          </span>
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Transaksi Saya Hari Ini
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <ShoppingCart className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">
            {formatNumber(data.todayTransactionCount)}
          </div>
          <div className="mt-1 text-xs text-slate-400">transaksi selesai</div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Penjualan Saya Hari Ini
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-700 tabular-nums">
            {formatRupiah(data.todaySales)}
          </div>
          <div className="mt-1 text-xs text-slate-400">total omzet hari ini</div>
        </div>
      </div>

      {/* Shortcut to Kasir */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-600 to-emerald-700 p-6 text-white shadow-sm">
        <div className="flex items-center gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
            <Store className="h-6 w-6 text-white" />
          </span>
          <div>
            <div className="text-lg font-bold tracking-tight">
              Mulai Transaksi Baru
            </div>
            <div className="text-sm text-emerald-100">
              Buka terminal kasir untuk melayani pelanggan dengan cepat
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/transaksi"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/20 active:scale-[0.98]"
          >
            <History className="h-4 w-4" />
            <span>Riwayat Transaksi</span>
          </Link>
          <Link
            href="/kasir"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-emerald-700 shadow-xs transition-all duration-200 hover:bg-emerald-50 active:scale-[0.98]"
          >
            <span>Buka Kasir</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {data.todayTransactionCount === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-10 text-center text-slate-500">
          <Moon className="mx-auto mb-2.5 h-8 w-8 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            Belum ada transaksi hari ini.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Klik &ldquo;Buka Kasir&rdquo; untuk memulai transaksi pertama Anda.
          </p>
        </div>
      )}
    </div>
  );
}
