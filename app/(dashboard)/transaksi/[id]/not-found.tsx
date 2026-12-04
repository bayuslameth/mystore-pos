import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";

export default function TransactionNotFound() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-xs">
      <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <FileSearch className="h-8 w-8" />
      </div>
      <h1 className="text-xl font-bold tracking-tight text-slate-900">
        Transaksi tidak ditemukan
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        Data transaksi yang Anda cari tidak tersedia atau tidak valid.
      </p>
      <div className="mt-6">
        <Link
          href="/transaksi"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Riwayat Transaksi</span>
        </Link>
      </div>
    </div>
  );
}
