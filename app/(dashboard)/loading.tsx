import { Loader2 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-xs">
      <Loader2 className="mx-auto mb-3 h-7 w-7 animate-spin text-emerald-600" />
      <p className="text-sm font-medium text-slate-500">Memuat data...</p>
    </div>
  );
}
