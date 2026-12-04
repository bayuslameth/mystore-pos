"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";

interface AlertBannerProps {
  type: "success" | "danger";
  message: string | null;
  onDismiss: () => void;
}

export function AlertBanner({ type, message, onDismiss }: AlertBannerProps) {
  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      role="alert"
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs transition-all duration-200 ${
        isSuccess
          ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
          : "border-rose-200 bg-rose-50/90 text-rose-900"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
      )}
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup"
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
          isSuccess
            ? "text-emerald-700 hover:bg-emerald-100"
            : "text-rose-700 hover:bg-rose-100"
        }`}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
