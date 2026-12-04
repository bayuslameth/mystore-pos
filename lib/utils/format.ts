export const LOW_STOCK_THRESHOLD = 10;

export function formatRupiah(value: number | string): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return "Rp 0";
  }
  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
  return `Rp ${formatted}`;
}

export function formatPaymentMethod(value: string): string {
  switch (value) {
    case "TUNAI":
      return "Tunai";
    case "QRIS":
      return "QRIS";
    case "DEBIT":
    case "DEBIT_TRANSFER":
      return "Debit / Transfer";
    default:
      return value;
  }
}

export function formatNumber(value: number | string): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return "0";
  }
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export interface StockStatusInfo {
  label: "Stok Aman" | "Stok Menipis" | "Habis";
  badgeClass: string;
}

export function getStockStatus(stockValue: number | string): StockStatusInfo {
  const stock = typeof stockValue === "string" ? Number(stockValue) : stockValue;
  if (!Number.isFinite(stock) || stock <= 0) {
    return {
      label: "Habis",
      badgeClass: "bg-rose-50 text-rose-700 border border-rose-200",
    };
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: "Stok Menipis",
      badgeClass: "bg-amber-50 text-amber-700 border border-amber-200",
    };
  }
  return {
    label: "Stok Aman",
    badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  };
}
