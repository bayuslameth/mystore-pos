"use client";

import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Printer,
} from "lucide-react";
import type {
  ReportTransactionRowDTO,
  SalesReportData,
} from "@/lib/services/report.service";
import { formatDateTime, formatNumber, formatRupiah } from "@/lib/utils/format";
import {
  reportFilterSchema,
  type ReportPeriod,
} from "@/lib/validations/report";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Pagination } from "@/components/ui/Pagination";
import {
  ReportAnalytics,
  type DailyRevenuePoint,
} from "@/components/laporan/ReportAnalytics";

type ReportTab = "transactions" | "product" | "category" | "cashier";

interface SalesReportClientProps {
  report: SalesReportData | null;
  initialPeriod: ReportPeriod;
  initialStartDate: string;
  initialEndDate: string;
  initialError?: string | null;
}

function getJakartaDate(isoDate: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(isoDate));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

function buildDailyRevenue(
  transactions: ReportTransactionRowDTO[],
  startDate: string,
  endDate: string
): DailyRevenuePoint[] {
  const revenueByDate = new Map<string, number>();
  for (const transaction of transactions) {
    const date = getJakartaDate(transaction.transaction_date);
    revenueByDate.set(
      date,
      (revenueByDate.get(date) ?? 0) + transaction.grandtotal
    );
  }

  const points: DailyRevenuePoint[] = [];
  const cursor = new Date(`${startDate}T00:00:00.000Z`);
  const lastDate = new Date(`${endDate}T00:00:00.000Z`);
  while (cursor <= lastDate) {
    const date = cursor.toISOString().slice(0, 10);
    points.push({ date, revenue: revenueByDate.get(date) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return points;
}

function escapeCsvValue(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function SalesReportClient({
  report,
  initialPeriod,
  initialStartDate,
  initialEndDate,
  initialError = null,
}: SalesReportClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [period, setPeriod] = useState<ReportPeriod>(initialPeriod);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [activeTab, setActiveTab] = useState<ReportTab>("transactions");
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [exportingType, setExportingType] = useState<
    "pdf" | "xlsx" | "csv" | null
  >(null);
  const [allTransactions, setAllTransactions] = useState<
    ReportTransactionRowDTO[]
  >([]);
  const [loadedTransactionsRangeKey, setLoadedTransactionsRangeKey] = useState<
    string | null
  >(null);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string | null>(
    null
  );
  const reportPeriod = report?.range.period;
  const reportStartDate = report?.range.startDateStr;
  const reportEndDate = report?.range.endDateStr;
  const reportTransactionCount = report?.summary.transactionCount;
  const reportRangeKey = `${reportPeriod ?? ""}:${reportStartDate ?? ""}:${reportEndDate ?? ""}:${reportTransactionCount ?? 0}`;
  const reportLoadingTransactions = Boolean(
    reportTransactionCount &&
      (isLoadingTransactions || loadedTransactionsRangeKey !== reportRangeKey)
  );
  const reportTransactionsError = reportTransactionCount
    ? transactionsError
    : null;

  useEffect(() => {
    if (
      !reportPeriod ||
      !reportStartDate ||
      !reportEndDate ||
      !reportTransactionCount
    ) return;

    const period = reportPeriod;
    const startDate = reportStartDate;
    const endDate = reportEndDate;
    const controller = new AbortController();
    async function loadAllTransactions() {
      setIsLoadingTransactions(true);
      setTransactionsError(null);
      const params = new URLSearchParams({
        period,
        page: "1",
        pageSize: "50",
      });
      if (period === "custom") {
        params.set("startDate", startDate);
        params.set("endDate", endDate);
      }

      try {
        const firstResponse = await fetch(`/api/laporan?${params}`, {
          signal: controller.signal,
        });
        if (!firstResponse.ok) {
          throw new Error("Gagal memuat transaksi laporan.");
        }

        const firstPage = (await firstResponse.json()) as SalesReportData;
        const rows = [...firstPage.transactions.items];

        for (let page = 2; page <= firstPage.transactions.totalPages; page++) {
          params.set("page", String(page));
          const response = await fetch(`/api/laporan?${params}`, {
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error("Gagal memuat seluruh transaksi laporan.");
          }
          const result = (await response.json()) as SalesReportData;
          rows.push(...result.transactions.items);
        }

        if (!controller.signal.aborted) {
          setAllTransactions(rows);
          setLoadedTransactionsRangeKey(reportRangeKey);
        }
      } catch {
        if (!controller.signal.aborted) {
          setTransactionsError(
            "Data tren dan CSV gagal dimuat. Coba muat ulang laporan."
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingTransactions(false);
      }
    }

    void loadAllTransactions();
    return () => controller.abort();
  }, [
    reportPeriod,
    reportStartDate,
    reportEndDate,
    reportTransactionCount,
    reportRangeKey,
  ]);

  function buildFilterQuery(nextPage = 1): string {
    const params = new URLSearchParams();
    params.set("period", period);
    if (period === "custom") {
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
    }
    if (nextPage > 1) params.set("page", String(nextPage));
    return params.toString();
  }

  function applyFilters(nextPeriod: ReportPeriod, nextPage = 1) {
    setErrorMessage(null);
    const parsed = reportFilterSchema.safeParse({
      period: nextPeriod,
      startDate: nextPeriod === "custom" ? startDate : undefined,
      endDate: nextPeriod === "custom" ? endDate : undefined,
      page: nextPage,
      pageSize: 10,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Filter periode tidak valid."
      );
      return;
    }

    const params = new URLSearchParams();
    params.set("period", parsed.data.period);
    if (parsed.data.period === "custom") {
      if (parsed.data.startDate) params.set("startDate", parsed.data.startDate);
      if (parsed.data.endDate) params.set("endDate", parsed.data.endDate);
    }
    if (parsed.data.page > 1) params.set("page", String(parsed.data.page));

    startTransition(() => {
      router.push(`/laporan?${params.toString()}`);
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(period, 1);
  }

  async function handleExport(type: "pdf" | "xlsx" | "csv") {
    setErrorMessage(null);
    if (type === "csv") {
      if (reportLoadingTransactions || reportTransactionsError) {
        setErrorMessage(
          reportTransactionsError ??
            "Tunggu sampai data transaksi selesai dimuat sebelum mengekspor."
        );
        return;
      }
      if (!report) return;

      setExportingType("csv");
      try {
        const header = [
          "Invoice",
          "Tanggal",
          "Kasir",
          "Subtotal",
          "Diskon",
          "Pajak",
          "Grand Total",
        ];
        const rows = (reportTransactionCount ? allTransactions : []).map(
          (transaction) => [
            transaction.invoice_number,
            formatDateTime(transaction.transaction_date),
            transaction.cashier_name,
            transaction.subtotal,
            transaction.discount,
            transaction.tax,
            transaction.grandtotal,
          ]
        );
        const csv = [header, ...rows]
          .map((row) => row.map(escapeCsvValue).join(","))
          .join("\r\n");
        const blob = new Blob(["\uFEFF", csv], {
          type: "text/csv;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `rekap-transaksi-${report.range.startDateStr}-${report.range.endDateStr}.csv`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        setErrorMessage("Gagal mengekspor rekap transaksi CSV.");
      } finally {
        setExportingType(null);
      }
      return;
    }

    const parsed = reportFilterSchema.safeParse({
      period: initialPeriod,
      startDate: initialPeriod === "custom" ? initialStartDate : undefined,
      endDate: initialPeriod === "custom" ? initialEndDate : undefined,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Filter laporan tidak valid."
      );
      return;
    }

    const params = new URLSearchParams();
    params.set("period", parsed.data.period);
    if (parsed.data.period === "custom") {
      if (parsed.data.startDate) params.set("startDate", parsed.data.startDate);
      if (parsed.data.endDate) params.set("endDate", parsed.data.endDate);
    }

    const endpoint =
      type === "pdf"
        ? `/api/laporan/pdf?${params.toString()}`
        : `/api/laporan/excel?format=xlsx&${params.toString()}`;

    setExportingType(type);
    try {
      const response = await fetch(endpoint);
      if (!response.ok) {
        let message = "Gagal mengekspor laporan. Silakan coba lagi.";
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) message = payload.error;
        } catch {
          // ignore non-JSON body
        }
        setErrorMessage(message);
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/);
      const defaultExt = type === "pdf" ? "pdf" : "xlsx";
      const filename =
        filenameMatch?.[1] ?? `laporan-penjualan.${defaultExt}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMessage("Gagal mengekspor laporan. Silakan coba lagi.");
    } finally {
      setExportingType(null);
    }
  }

  const isEmpty = !report || report.summary.transactionCount === 0;
  const dailyRevenue = useMemo(
    () => {
      if (
        !reportTransactionCount ||
        loadedTransactionsRangeKey !== reportRangeKey ||
        !reportStartDate ||
        !reportEndDate
      ) {
        return [];
      }
      return buildDailyRevenue(
        allTransactions,
        reportStartDate,
        reportEndDate
      );
    },
    [
      allTransactions,
      loadedTransactionsRangeKey,
      reportEndDate,
      reportRangeKey,
      reportStartDate,
      reportTransactionCount,
    ]
  );
  const totalItemsSold =
    report?.byProduct.reduce((total, product) => total + product.qty_sold, 0) ??
    0;
  const averageTransaction =
    report && report.summary.transactionCount > 0
      ? report.summary.grandtotal / report.summary.transactionCount
      : 0;

  return (
    <div className="report-page space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Laporan Penjualan
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Analisis penjualan berdasarkan periode, produk, kategori, dan kasir
          </p>
        </div>

        <div className="report-no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={exportingType !== null || Boolean(initialError)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 text-xs font-semibold text-rose-700 transition-all hover:bg-rose-100 active:scale-[0.98] disabled:opacity-50"
          >
            {exportingType === "pdf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            <span>
              {exportingType === "pdf" ? "Mengekspor..." : "Export PDF"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            disabled={exportingType !== null || Boolean(initialError)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.98] disabled:opacity-50"
          >
            {exportingType === "xlsx" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5" />
            )}
            <span>
              {exportingType === "xlsx" ? "Mengekspor..." : "Export Excel"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={
              exportingType !== null ||
              Boolean(initialError) ||
              reportLoadingTransactions ||
              Boolean(reportTransactionsError)
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
          >
            {exportingType === "csv" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            <span>
              {exportingType === "csv" ? "Mengekspor..." : "Export CSV"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!report || Boolean(initialError)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      <div className="report-no-print">
        <AlertBanner
          type="danger"
          message={errorMessage ?? reportTransactionsError}
          onDismiss={() => {
            setErrorMessage(null);
            setTransactionsError(null);
          }}
        />
      </div>

      {/* Filter Periode */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <form
          onSubmit={handleFilterSubmit}
          className="report-no-print grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-12"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="reportPeriod"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              Periode
            </label>
            <select
              id="reportPeriod"
              value={period}
              onChange={(e) => {
                const next = e.target.value as ReportPeriod;
                setPeriod(next);
                if (next !== "custom") {
                  applyFilters(next, 1);
                }
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
            >
              <option value="today">Hari ini</option>
              <option value="week">Minggu ini</option>
              <option value="month">Bulan ini</option>
              <option value="custom">Rentang kustom</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="reportStartDate"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              Tanggal Mulai
            </label>
            <input
              id="reportStartDate"
              type="date"
              value={
                period === "custom"
                  ? startDate
                  : report?.range.startDateStr ?? startDate
              }
              onChange={(e) => setStartDate(e.target.value)}
              disabled={period !== "custom"}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="reportEndDate"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              Tanggal Akhir
            </label>
            <input
              id="reportEndDate"
              type="date"
              value={
                period === "custom"
                  ? endDate
                  : report?.range.endDateStr ?? endDate
              }
              onChange={(e) => setEndDate(e.target.value)}
              disabled={period !== "custom"}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60 sm:w-auto"
            >
              <Filter className="h-4 w-4" />
              <span>Terapkan</span>
            </button>
          </div>
        </form>

        {report && (
          <p className="mt-3 text-xs text-slate-500">
            Periode aktif:{" "}
            <strong className="text-slate-800">
              {report.range.periodLabel}
            </strong>{" "}
            ({report.range.startDateStr} s/d {report.range.endDateStr}) &middot;
            Hanya menghitung transaksi berstatus{" "}
            <strong className="text-emerald-700">Selesai</strong>.
          </p>
        )}
      </div>

      {/* Summary Cards */}
      {report && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Total Omzet</div>
            <div className="mt-2 text-xl font-extrabold text-emerald-700 tabular-nums">
              {formatRupiah(report.summary.grandtotal)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">
              Total Transaksi
            </div>
            <div className="mt-2 text-xl font-extrabold text-slate-950 tabular-nums">
              {formatNumber(report.summary.transactionCount)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">
              Rata-rata Transaksi
            </div>
            <div className="mt-2 text-xl font-extrabold text-slate-950 tabular-nums">
              {formatRupiah(averageTransaction)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">
              Total Item Terjual
            </div>
            <div className="mt-2 text-xl font-extrabold text-slate-950 tabular-nums">
              {formatNumber(totalItemsSold)}
            </div>
          </div>
        </div>
      )}

      {report && (
        <ReportAnalytics
          dailyRevenue={dailyRevenue}
          topProducts={report.byProduct}
          isLoading={reportLoadingTransactions}
        />
      )}

      {/* Tabs & Tables */}
      {report && (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-4 pt-3 sm:px-6">
            <div
              className="flex flex-wrap gap-1.5 pb-3"
              role="tablist"
              aria-label="Kategori laporan"
            >
              {(
                [
                  ["transactions", "Ringkasan Transaksi"],
                  ["product", "Per Produk"],
                  ["category", "Per Kategori"],
                  ["cashier", "Per Kasir"],
                ] as const
              ).map(([tabKey, tabLabel]) => {
                const isActive = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tabKey)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    {tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {isPending ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="mb-2 h-7 w-7 animate-spin text-emerald-600" />
                <p className="text-sm text-slate-500">Memuat data laporan...</p>
              </div>
            ) : isEmpty ? (
              <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
                <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <BarChart3 className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  Belum ada data penjualan pada periode ini.
                </p>
              </div>
            ) : activeTab === "transactions" ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                      <tr>
                        <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                        <th className="px-4 py-3">Invoice</th>
                        <th className="px-4 py-3">Tanggal</th>
                        <th className="px-4 py-3">Kasir</th>
                        <th className="px-4 py-3">Subtotal</th>
                        <th className="px-4 py-3">Diskon</th>
                        <th className="px-4 py-3">Pajak</th>
                        <th className="rounded-r-xl px-4 py-3 text-right">
                          Grandtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.transactions.items.map((row, idx) => {
                        const rowNumber =
                          (report.transactions.page - 1) *
                            report.transactions.pageSize +
                          idx +
                          1;
                        return (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                              {rowNumber}
                            </td>
                            <td className="px-4 py-3.5">
                              <code className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                                {row.invoice_number}
                              </code>
                            </td>
                            <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500 tabular-nums">
                              {formatDateTime(row.transaction_date)}
                            </td>
                            <td className="px-4 py-3.5 font-medium text-slate-800">
                              {row.cashier_name}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                              {formatRupiah(row.subtotal)}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                              {formatRupiah(row.discount)}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                              {formatRupiah(row.tax)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-950 tabular-nums">
                              {formatRupiah(row.grandtotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={report.transactions.page}
                  totalPages={report.transactions.totalPages}
                  totalItems={report.transactions.totalItems}
                  pageSize={report.transactions.pageSize}
                  onPageChange={(nextPage) => {
                    const q = buildFilterQuery(nextPage);
                    startTransition(() => {
                      router.push(`/laporan?${q}`);
                    });
                  }}
                  disabled={isPending}
                />
              </>
            ) : activeTab === "product" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                      <th className="px-4 py-3">Kode Produk</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Qty Terjual</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">
                        Omzet
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byProduct.map((row, idx) => (
                      <tr
                        key={row.product_id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <code className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                            {row.code}
                          </code>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {row.name}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {row.category_name}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800 tabular-nums">
                          {formatNumber(row.qty_sold)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-950 tabular-nums">
                          {formatRupiah(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : activeTab === "category" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Qty Terjual</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">
                        Omzet
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byCategory.map((row, idx) => (
                      <tr
                        key={row.category_id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {row.category_name}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800 tabular-nums">
                          {formatNumber(row.qty_sold)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-950 tabular-nums">
                          {formatRupiah(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                      <th className="px-4 py-3">Kasir</th>
                      <th className="px-4 py-3">Jumlah Transaksi</th>
                      <th className="px-4 py-3">Total Subtotal</th>
                      <th className="px-4 py-3">Total Diskon</th>
                      <th className="px-4 py-3">Total Pajak</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">
                        Total Grandtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byCashier.map((row, idx) => (
                      <tr
                        key={row.user_id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {row.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            @{row.username}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800 tabular-nums">
                          {formatNumber(row.transaction_count)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                          {formatRupiah(row.subtotal)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                          {formatRupiah(row.discount)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                          {formatRupiah(row.tax)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-950 tabular-nums">
                          {formatRupiah(row.grandtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
