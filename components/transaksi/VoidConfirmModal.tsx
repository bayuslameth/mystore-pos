"use client";

import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import { formatRupiah } from "@/lib/utils/format";
import { ModalShell } from "@/components/ui/ModalShell";

export interface VoidTargetInfo {
  id: number;
  invoice_number: string;
  grandtotal: number;
  cashier_name: string;
}

interface VoidConfirmModalProps {
  target: VoidTargetInfo | null;
  isLoading: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function VoidConfirmModal({
  target,
  isLoading,
  errorMessage,
  onConfirm,
  onClose,
}: VoidConfirmModalProps) {
  return (
    <ModalShell
      isOpen={Boolean(target)}
      title="Void Transaksi"
      onClose={() => !isLoading && onClose()}
    >
      <div className="space-y-4 px-6 py-5">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {target && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice</span>
                <span className="font-bold text-slate-900">
                  {target.invoice_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(target.grandtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kasir</span>
                <span className="font-semibold text-slate-800">
                  {target.cashier_name}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                Yakin ingin membatalkan transaksi{" "}
                <strong>{target.invoice_number}</strong>? Transaksi akan
                ditandai sebagai <strong>VOID</strong> (tidak dihapus) dan stok
                produk akan dikembalikan.
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-[0.98] disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            "Void Transaksi"
          )}
        </button>
      </div>
    </ModalShell>
  );
}
