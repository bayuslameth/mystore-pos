"use client";

import { useState } from "react";
import { Check, CheckCircle2, Printer, X, XCircle } from "lucide-react";
import type { ReceiptDTO } from "@/lib/services/pos.service";
import {
  formatNumber,
  formatPaymentMethod,
  formatRupiah,
} from "@/lib/utils/format";

type PrintFormat = "58mm" | "80mm" | "a4";

interface ReceiptModalProps {
  receipt: ReceiptDTO | null;
  onNewTransaction: () => void;
  closeLabel?: string;
}

function formatReceiptDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ReceiptModal({
  receipt,
  onNewTransaction,
  closeLabel = "Transaksi Baru",
}: ReceiptModalProps) {
  const [printFormat, setPrintFormat] = useState<PrintFormat>("80mm");

  if (!receipt) return null;

  const isVoid = receipt.status === "void";
  const formatClass =
    printFormat === "58mm"
      ? "receipt-format-58mm"
      : printFormat === "80mm"
      ? "receipt-format-80mm"
      : "receipt-format-a4";

  return (
    <div
      className="receipt-modal-root fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
    >
      <div className="receipt-modal-card w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Header */}
        <div className="no-print flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div
            className={`flex items-center gap-2 text-base font-bold tracking-tight ${
              isVoid ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {isVoid ? (
              <XCircle className="h-5 w-5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            )}
            <h2>
              {isVoid
                ? `Struk Transaksi (VOID) — ${receipt.invoice_number}`
                : `Transaksi Berhasil — ${receipt.invoice_number}`}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Tutup"
            onClick={onNewTransaction}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] overflow-y-auto p-6">
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <span className="text-xs font-semibold text-slate-500">
              Format Cetak Struk:
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group">
              {(
                [
                  ["58mm", "Thermal 58 mm"],
                  ["80mm", "Thermal 80 mm"],
                  ["a4", "A4"],
                ] as const
              ).map(([fmt, label]) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPrintFormat(fmt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    printFormat === fmt
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className={`receipt-print-area ${formatClass}`}>
            <div className="mb-2 text-center">
              <div className="text-base font-bold">myStore POS</div>
              {isVoid && (
                <div className="mt-1 border border-black py-1 font-bold">
                  *** STATUS: VOID (DIBATALKAN) ***
                </div>
              )}
            </div>

            <div className="receipt-divider" />

            <div className="flex justify-between">
              <span>Invoice</span>
              <span className="font-bold">{receipt.invoice_number}</span>
            </div>
            <div className="flex justify-between">
              <span>Tanggal</span>
              <span>{formatReceiptDate(receipt.transaction_date)}</span>
            </div>
            <div className="flex justify-between">
              <span>Kasir</span>
              <span>{receipt.cashier_name}</span>
            </div>

            <div className="receipt-divider" />

            <div className="mb-1 flex justify-between font-bold">
              <span>Produk</span>
              <span>Subtotal</span>
            </div>

            <div className="receipt-divider" />

            <div className="space-y-1.5">
              {receipt.items.map((item) => (
                <div key={item.product_id}>
                  <div className="font-semibold">{item.name}</div>
                  <div className="flex justify-between">
                    <span>
                      {formatNumber(item.quantity)} {item.unit} x{" "}
                      {formatRupiah(item.price)}
                    </span>
                    <span className="tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="receipt-divider" />

            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatRupiah(receipt.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Diskon</span>
              <span className="tabular-nums">
                {formatRupiah(receipt.discount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Pajak ({receipt.tax_rate}%)</span>
              <span className="tabular-nums">{formatRupiah(receipt.tax)}</span>
            </div>

            <div className="receipt-divider" />

            <div className="flex justify-between font-bold">
              <span>TOTAL</span>
              <span className="tabular-nums">
                {formatRupiah(receipt.grandtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Metode Bayar</span>
              <span className="font-semibold">
                {formatPaymentMethod(receipt.paymentMethod)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Bayar</span>
              <span className="tabular-nums">
                {formatRupiah(receipt.payment)}
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Kembalian</span>
              <span className="tabular-nums">
                {formatRupiah(receipt.change)}
              </span>
            </div>

            <div className="receipt-divider" />
            <div className="mt-2 text-center">
              {isVoid
                ? "Dokumen transaksi dibatalkan (VOID)"
                : "Terima kasih telah berbelanja!"}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="no-print flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 text-sm font-semibold text-emerald-700 transition-all hover:bg-emerald-50 active:scale-[0.98]"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={onNewTransaction}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
          >
            <Check className="h-4 w-4" />
            <span>{closeLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
