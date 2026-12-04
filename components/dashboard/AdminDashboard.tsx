"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Info,
  Package,
  ShoppingCart,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { SalesChart } from "@/components/dashboard/SalesChart";
import type { AdminDashboardData } from "@/lib/services/dashboard.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";

interface AdminDashboardProps {
  data: AdminDashboardData;
  userName: string;
}

export function AdminDashboard({ data, userName }: AdminDashboardProps) {
  const [period, setPeriod] = useState<7 | 30>(30);
  const chartData = period === 7 ? data.chart7 : data.chart30;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Selamat datang kembali,{" "}
            <span className="font-semibold text-slate-800">{userName}</span>{" "}
            <span className="ml-1 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              Admin
            </span>
          </p>
        </div>

        <Link
          href="/kasir"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98]"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>Buka Kasir</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Penjualan Hari Ini"
          value={formatRupiah(data.todaySales)}
          icon={Wallet}
          tone="emerald"
          badge="Omzet"
        />
        <SummaryCard
          label="Transaksi Hari Ini"
          value={formatNumber(data.todayTransactionCount)}
          suffix="transaksi"
          icon={ShoppingCart}
          tone="sky"
          badge="Aktif"
        />
        <SummaryCard
          label="Total Produk"
          value={formatNumber(data.totalActiveProducts)}
          suffix="produk aktif"
          icon={Package}
          tone="violet"
          badge="Katalog"
        />
        <SummaryCard
          label="Stok Menipis"
          value={formatNumber(data.lowStockCount)}
          suffix="produk perlu restock"
          icon={AlertTriangle}
          tone="amber"
          badge={data.lowStockCount > 0 ? "Perhatian" : "Aman"}
        />
      </div>

      {data.todayTransactionCount === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Info className="h-4 w-4" />
            </span>
            <span>Belum ada transaksi tercatat hari ini.</span>
          </div>
          <Link
            href="/kasir"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98]"
          >
            <span>Mulai Transaksi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Sales Chart Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Grafik Penjualan
            </h2>
            <p className="text-xs text-slate-500">
              Tren omzet harian toko dalam {period} hari terakhir
            </p>
          </div>

          <div
            className="inline-flex rounded-xl bg-slate-100 p-1"
            role="group"
            aria-label="Periode penjualan"
          >
            <button
              type="button"
              onClick={() => setPeriod(7)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                period === 7
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => setPeriod(30)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                period === 30
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              30 Hari
            </button>
          </div>
        </div>

        <div className="p-6">
          {chartData.every((point) => point.total === 0) ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <TrendingUp className="mb-2 h-10 w-10 opacity-40" />
              <p className="text-sm font-medium text-slate-500">
                Belum ada data penjualan pada periode ini.
              </p>
            </div>
          ) : (
            <SalesChart data={chartData} label={`Penjualan ${period} Hari`} />
          )}
        </div>
      </div>

      {/* Bottom Two Columns */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Top 5 Products */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Top 5 Produk Terlaris
            </h2>
            <Link
              href="/laporan"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Lihat Laporan &rarr;
            </Link>
          </div>
          <div className="flex-1 overflow-x-auto">
            {data.topProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Belum ada data produk terlaris.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="w-14 px-5 py-3 text-center">Rank</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3 text-right">Qty Terjual</th>
                    <th className="px-5 py-3 text-right">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.topProducts.map((product, index) => (
                    <tr
                      key={product.productId}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                            index === 0
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {product.productName}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-slate-400">
                          {product.productCode}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-700 tabular-nums">
                        {formatNumber(product.totalQty)} {product.unit}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                        {formatRupiah(product.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Low Stock Products */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Peringatan Stok Menipis
            </h2>
            <Link
              href="/produk"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Semua Produk &rarr;
            </Link>
          </div>
          <div className="flex-1 overflow-x-auto">
            {data.lowStockProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Semua stok dalam kondisi aman.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Produk</th>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-5 py-3 text-right">Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.lowStockProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {product.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <code className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {product.code}
                        </code>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                            product.stock <= 2
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {formatNumber(product.stock)} {product.unit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: string;
  suffix?: string;
  badge: string;
  icon: LucideIcon;
  tone: "emerald" | "sky" | "violet" | "amber";
}

function SummaryCard({
  label,
  value,
  suffix,
  badge,
  icon: Icon,
  tone,
}: SummaryCardProps) {
  const toneMap = {
    emerald: {
      iconBox: "bg-emerald-50 text-emerald-600",
      pill: "bg-emerald-50 text-emerald-700",
    },
    sky: {
      iconBox: "bg-sky-50 text-sky-600",
      pill: "bg-sky-50 text-sky-700",
    },
    violet: {
      iconBox: "bg-violet-50 text-violet-600",
      pill: "bg-violet-50 text-violet-700",
    },
    amber: {
      iconBox: "bg-amber-50 text-amber-600",
      pill: "bg-amber-50 text-amber-700",
    },
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${toneMap.iconBox}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${toneMap.pill}`}
        >
          {badge}
        </span>
      </div>
      <div className="mt-4">
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
          {value}
        </div>
        {suffix && (
          <div className="mt-0.5 text-xs text-slate-400">{suffix}</div>
        )}
      </div>
    </div>
  );
}
