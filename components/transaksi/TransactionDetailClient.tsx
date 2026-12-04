"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer, XCircle } from "lucide-react";
import type { TransactionDetailDTO } from "@/lib/services/transaction.service";
import {
  formatDateTime,
  formatNumber,
  formatPaymentMethod,
  formatRupiah,
} from "@/lib/utils/format";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ReceiptModal } from "@/components/kasir/ReceiptModal";
import { VoidConfirmModal } from "./VoidConfirmModal";

interface TransactionDetailClientProps {
  detail: TransactionDetailDTO;
  isAdmin: boolean;
}

export function TransactionDetailClient({
  detail,
  isAdmin,
}: TransactionDetailClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [showReceipt, setShowReceipt] = useState(false);
  const [isVoidOpen, setIsVoidOpen] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  const isVoid = detail.status === "void";

  async function handleConfirmVoid() {
    if (isVoiding) return;
    setVoidError(null);
    setIsVoiding(true);

    try {
      const response = await fetch(`/api/transaksi/${detail.id}/void`, {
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

      setIsVoidOpen(false);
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

  return (
    <>
      <div className="no-print space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
              Detail Transaksi &mdash; {detail.invoice_number}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Informasi lengkap item dan pembayaran transaksi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/transaksi"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Struk</span>
            </button>
            {isAdmin && !isVoid && (
              <button
                type="button"
                onClick={() => {
                  setVoidError(null);
                  setIsVoidOpen(true);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-[0.98]"
              >
                <XCircle className="h-4 w-4" />
                <span>Void Transaksi</span>
              </button>
            )}
          </div>
        </div>

        <AlertBanner
          type={feedback?.type ?? "success"}
          message={feedback?.message ?? null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Informasi Transaksi
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
                <div>
                  <div className="text-xs font-medium text-slate-400">
                    Invoice
                  </div>
                  <div className="mt-1 font-bold text-emerald-700">
                    {detail.invoice_number}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">
                    Tanggal
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-800 tabular-nums">
                    {formatDateTime(detail.transaction_date)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">
                    Kasir
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-800">
                    {detail.cashier_name}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">
                    Status
                  </div>
                  <div className="mt-1">
                    {isVoid ? (
                      <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                        VOID
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Selesai
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Daftar Item Transaksi
                </h2>
              </div>
              <div className="overflow-x-auto p-4 sm:p-6">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Harga</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3">Satuan</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detail.items.map((item, idx) => (
                      <tr
                        key={`${item.product_id}-${idx}`}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {item.name}
                          </div>
                          <code className="text-xs text-slate-400">
                            {item.code}
                          </code>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800 tabular-nums">
                          {formatNumber(item.quantity)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {item.unit}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-950 tabular-nums">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Ringkasan Pembayaran
                </h2>
              </div>
              <div className="space-y-3 p-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {formatRupiah(detail.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Diskon</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {formatRupiah(detail.discount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    Pajak ({detail.tax_rate}%)
                  </span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {formatRupiah(detail.tax)}
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Grand Total
                    </span>
                    <span className="text-xl font-extrabold text-emerald-700 tabular-nums">
                      {formatRupiah(detail.grandtotal)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Metode Bayar</span>
                    <span className="font-semibold text-slate-800">
                      {formatPaymentMethod(detail.paymentMethod)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pembayaran</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(detail.payment)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kembalian</span>
                    <span className="font-bold text-emerald-600 tabular-nums">
                      {formatRupiah(detail.change)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ReceiptModal
        receipt={showReceipt ? detail : null}
        onNewTransaction={() => setShowReceipt(false)}
        closeLabel="Tutup"
      />

      <VoidConfirmModal
        target={
          isVoidOpen
            ? {
                id: detail.id,
                invoice_number: detail.invoice_number,
                grandtotal: detail.grandtotal,
                cashier_name: detail.cashier_name,
              }
            : null
        }
        isLoading={isVoiding}
        errorMessage={voidError}
        onConfirm={handleConfirmVoid}
        onClose={() => setIsVoidOpen(false)}
      />
    </>
  );
}
