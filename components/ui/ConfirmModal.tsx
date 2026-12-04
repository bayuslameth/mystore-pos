"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { ModalShell } from "./ModalShell";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: "danger" | "primary" | "warning";
  isLoading?: boolean;
  errorMessage?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "Hapus",
  confirmVariant = "danger",
  isLoading = false,
  errorMessage = null,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const variantClasses =
    confirmVariant === "danger"
      ? "bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500"
      : confirmVariant === "warning"
      ? "bg-amber-500 text-slate-950 hover:bg-amber-600 focus-visible:ring-amber-500"
      : "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500";

  return (
    <ModalShell isOpen={isOpen} title={title} onClose={onClose} size="sm">
      <div className="px-6 py-5">
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 active:scale-[0.98] disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-xs transition-all duration-200 active:scale-[0.98] disabled:opacity-60 ${variantClasses}`}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </ModalShell>
  );
}
