import { Layers } from "lucide-react";

interface PlaceholderCardProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon?: string;
}

export function PlaceholderCard({
  title,
  description,
  phaseLabel,
}: PlaceholderCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-xs">
      <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <Layers className="h-8 w-8" />
      </div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{description}</p>
      <span className="mt-4 inline-flex items-center rounded-full bg-slate-100 px-3.5 py-1 text-xs font-semibold text-slate-600">
        {phaseLabel}
      </span>
    </div>
  );
}
