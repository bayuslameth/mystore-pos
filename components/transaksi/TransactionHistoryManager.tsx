"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  FileText,
  Loader2,
  Printer,
  Search,
  XCircle,
} from "lucide-react";
import type { PaginatedResult } from "@/lib/services/category.service";
import type { ReceiptDTO } from "@/lib/services/pos.service";
import type {
  CashierOption,
  TransactionSummaryDTO,
} from "@/lib/services/transaction.service";
import {
  formatDateTime,
  formatPaymentMethod,
  formatRupiah,
} from "@/lib/utils/format";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Pagination } from "@/components/ui/Pagination";
import { ReceiptModal } from "@/components/kasir/ReceiptModal";
import { VoidConfirmModal, type VoidTargetInfo } from "./VoidConfirmModal";

interface TransactionHistoryManagerProps {
  initialData: PaginatedResult<TransactionSummaryDTO>;
  isAdmin: boolean;
  cashiers: CashierOption[];
  initialFilters: {
    search: string;
    from: string;
    to: string;
    cashier: string;
  };
}

export function TransactionHistoryManager({
  initialData,
  isAdmin,
  cashiers,
  initialFilters,
}: TransactionHistoryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialFilters.search);
  const [dateFrom, setDateFrom] = useState(initialFilters.from);
  const [dateTo, setDateTo] = useState(initialFilters.to);
  const [cashier, setCashier] = useState(initialFilters.cashier);

  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Reprint state
  const [loadingPrintId, setLoadingPrintId] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<ReceiptDTO | null>(null);

  // Void state
  const [voidTarget, setVoidTarget] = useState<VoidTargetInfo | null>(null);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);

  function navigateWithFilters(paramsObj: {
    search: string;
    from: string;
    to: string;
    cashier: string;
    page: number;
  }) {
    const params = new URLSearchParams();
    if (paramsObj.search.trim()) params.set("search", paramsObj.search.trim());
    if (paramsObj.from) params.set("from", paramsObj.from);
    if (paramsObj.to) params.set("to", paramsObj.to);
    if (isAdmin && paramsObj.cashier) params.set("cashier", paramsObj.cashier);
    if (paramsObj.page > 1) params.set("page", String(paramsObj.page));

    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/transaksi?${query}` : "/transaksi");
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithFilters({
      search,
      from: dateFrom,
      to: dateTo,
      cashier,
      page: 1,
    });
  }

  function handleResetFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setCashier("");
    navigateWithFilters({
      search: "",
      from: "",
      to: "",
      cashier: "",
      page: 1,
    });
  }

  async function handleOpenReprint(transactionId: number) {
    setFeedback(null);
    setLoadingPrintId(transactionId);
    try {
      const response = await fetch(`/api/transaksi/${transactionId}`);
      const payload = (await response.json()) as {
        data?: ReceiptDTO;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        setFeedback({
          type: "danger",
          message: payload.error ?? "Gagal memuat data struk transaksi.",
        });
        return;
      }

      setReceipt(payload.data);
    } catch {
      setFeedback({
        type: "danger",
        message: "Gagal memuat data struk transaksi.",
      });
    } finally {
      setLoadingPrintId(null);
    }
  }

  async function handleConfirmVoid() {
    if (!voidTarget || isVoiding) return;
    setVoidError(null);
    setIsVoiding(true);

    try {
      const response = await fetch(`/api/transaksi/${voidTarget.id}/void`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setVoidError(
          payload.error ?? "Transaksi gagal dibatalkan. Silakan coba lagi."
        );
        setIsVoiding(false);
        return;
      }

      setVoidTarget(null);
      setIsVoiding(false);
      setFeedback({
        type: "success",
        message:
          payload.message ??
          "Transaksi berhasil dibatalkan. Stok telah dikembalikan.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setVoidError("Transaksi gagal dibatalkan. Silakan coba lagi.");
      setIsVoiding(false);
    }
  }

  const hasActiveFilter = Boolean(
    initialFilters.search ||
      initialFilters.from ||
      initialFilters.to ||
      (isAdmin && initialFilters.cashier)
  );

  return (
    <>
      <div className="no-print space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Riwayat Transaksi
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {isAdmin
              ? "Daftar seluruh transaksi penjualan toko"
              : "Daftar transaksi penjualan Anda"}
          </p>
        </div>

        <AlertBanner
          type={feedback?.type ?? "success"}
          message={feedback?.message ?? null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {/* Filter Bar */}
          <div className="border-b border-slate-100 p-4 sm:px-6">
            <form
              onSubmit={handleFilterSubmit}
              className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-12"
            >
              <div className="lg:col-span-3">
                <label
                  htmlFor="txSearch"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Cari Invoice
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="txSearch"
                    type="text"
                    placeholder="Nomor invoice..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="txDateFrom"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="txDateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
                />
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="txDateTo"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Tanggal Akhir
                </label>
                <input
                  id="txDateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
                />
              </div>

              {isAdmin && (
                <div className="lg:col-span-3">
                  <label
                    htmlFor="txCashier"
                    className="mb-1.5 block text-xs font-semibold text-slate-600"
                  >
                    Kasir
                  </label>
                  <select
                    id="txCashier"
                    value={cashier}
                    onChange={(e) => setCashier(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
                  >
                    <option value="">Semua Kasir</option>
                    {cashiers.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name} (@{c.username})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 lg:col-span-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  Terapkan
                </button>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    disabled={isPending}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Table */}
          <div className="p-4 sm:p-6">
            {isPending ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="mb-2 h-7 w-7 animate-spin text-emerald-600" />
                <p className="text-sm text-slate-500">
                  Memuat riwayat transaksi...
                </p>
              </div>
            ) : initialData.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
                <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <FileText className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  {hasActiveFilter
                    ? "Transaksi tidak ditemukan."
                    : "Belum ada transaksi."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Tanggal</th>
                      <th className="px-4 py-3">Kasir</th>
                      <th className="px-4 py-3">Metode Bayar</th>
                      <th className="px-4 py-3">Subtotal</th>
                      <th className="px-4 py-3">Diskon</th>
                      <th className="px-4 py-3">Pajak</th>
                      <th className="px-4 py-3">Grand Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="w-56 rounded-r-xl px-4 py-3 text-right">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {initialData.items.map((item, idx) => {
                      const rowNumber =
                        (initialData.page - 1) * initialData.pageSize + idx + 1;
                      const isVoid = item.status === "void";

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                            {rowNumber}
                          </td>
                          <td className="px-4 py-3.5">
                            <code className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                              {item.invoice_number}
                            </code>
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500 tabular-nums">
                            {formatDateTime(item.transaction_date)}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-800">
                            {item.cashier_name}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                              {formatPaymentMethod(item.paymentMethod)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                            {formatRupiah(item.subtotal)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                            {formatRupiah(item.discount)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                            {formatRupiah(item.tax)}
                          </td>
                          <td className="px-4 py-3.5 font-bold whitespace-nowrap text-slate-950 tabular-nums">
                            {formatRupiah(item.grandtotal)}
                          </td>
                          <td className="px-4 py-3.5">
                            {isVoid ? (
                              <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                Void
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                Selesai
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/transaksi/${item.id}`}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Detail</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenReprint(item.id)}
                                disabled={loadingPrintId === item.id}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>
                                  {loadingPrintId === item.id ? "..." : "Cetak"}
                                </span>
                              </button>
                              {isAdmin && !isVoid && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoidError(null);
                                    setVoidTarget({
                                      id: item.id,
                                      invoice_number: item.invoice_number,
                                      grandtotal: item.grandtotal,
                                      cashier_name: item.cashier_name,
                                    });
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/60 px-2.5 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-100 active:scale-[0.98]"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Void</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={initialData.page}
              totalPages={initialData.totalPages}
              totalItems={initialData.totalItems}
              pageSize={initialData.pageSize}
              onPageChange={(nextPage) =>
                navigateWithFilters({
                  search: initialFilters.search,
                  from: initialFilters.from,
                  to: initialFilters.to,
                  cashier: initialFilters.cashier,
                  page: nextPage,
                })
              }
              disabled={isPending}
            />
          </div>
        </div>
      </div>

      <ReceiptModal
        receipt={receipt}
        onNewTransaction={() => setReceipt(null)}
        closeLabel="Tutup"
      />

      <VoidConfirmModal
        target={voidTarget}
        isLoading={isVoiding}
        errorMessage={voidError}
        onConfirm={handleConfirmVoid}
        onClose={() => setVoidTarget(null)}
      />
    </>
  );
}
