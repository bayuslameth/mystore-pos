"use client";

import { useState } from "react";
import type { ProductReportRowDTO } from "@/lib/services/report.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
}

interface ReportAnalyticsProps {
  dailyRevenue: DailyRevenuePoint[];
  topProducts: ProductReportRowDTO[];
  isLoading: boolean;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatShortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1] ?? ""}`;
}

function formatCompactRupiah(value: number): string {
  if (value >= 1_000_000) {
    return `Rp ${formatNumber(value / 1_000_000)} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${formatNumber(value / 1_000)} rb`;
  }
  return formatRupiah(value);
}

function DailyRevenueChart({
  data,
}: {
  data: DailyRevenuePoint[];
}) {
  const [activeIndex, setActiveIndex] = useState(
    Math.max(data.length - 1, 0)
  );
  const width = Math.max(720, data.length * 64);
  const height = 250;
  const padding = { top: 18, right: 24, bottom: 38, left: 78 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxRevenue = data.reduce(
    (max, point) => Math.max(max, point.revenue),
    0
  );
  const scaleMax = maxRevenue > 0 ? maxRevenue * 1.15 : 1;
  const points = data.map((point, index) => ({
    ...point,
    x:
      padding.left +
      (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth),
    y:
      padding.top +
      plotHeight -
      (point.revenue / scaleMax) * plotHeight,
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`
    : "";
  const selectedPoint = data[activeIndex];
  const labelStep = Math.max(1, Math.ceil(data.length / 10));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">
          Pendapatan dari transaksi selesai per hari
        </p>
        {selectedPoint && (
          <p className="text-sm font-bold text-emerald-700 tabular-nums">
            {formatShortDate(selectedPoint.date)} ·{" "}
            {formatRupiah(selectedPoint.revenue)}
          </p>
        )}
      </div>
      {data.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
          Belum ada transaksi pada periode ini.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Grafik tren pendapatan harian"
            className="block max-w-none"
          >
            <defs>
              <linearGradient
                id="report-revenue-fill"
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0.015" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((fraction) => {
              const y = padding.top + plotHeight * fraction;
              return (
                <g key={fraction}>
                  <line
                    x1={padding.left}
                    x2={width - padding.right}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="4 5"
                  />
                  <text
                    x={padding.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="10"
                  >
                    {formatCompactRupiah(scaleMax * (1 - fraction))}
                  </text>
                </g>
              );
            })}
            <path d={areaPath} fill="url(#report-revenue-fill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#059669"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
            />
            {points.map((point, index) => (
              <g
                key={point.date}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
              >
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={activeIndex === index ? 6 : 4}
                  fill={activeIndex === index ? "#047857" : "#059669"}
                  stroke="white"
                  strokeWidth="2"
                  tabIndex={0}
                  aria-label={`${formatShortDate(point.date)}: ${formatRupiah(point.revenue)}`}
                  className="cursor-pointer outline-none focus:ring-2"
                >
                  <title>
                    {formatShortDate(point.date)}: {formatRupiah(point.revenue)}
                  </title>
                </circle>
                {index % labelStep === 0 && (
                  <text
                    x={point.x}
                    y={height - 12}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="11"
                  >
                    {formatShortDate(point.date)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

function TopProductsChart({ products }: { products: ProductReportRowDTO[] }) {
  const maxQuantity = products.reduce(
    (max, product) => Math.max(max, product.qty_sold),
    0
  );

  if (products.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
        Belum ada produk terjual pada periode ini.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {products.map((product, index) => (
        <div key={product.product_id}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                <span className="mr-2 text-xs font-bold text-slate-400">
                  {index + 1}.
                </span>
                {product.name}
              </p>
              <p className="pl-5 text-xs text-slate-500">
                {formatRupiah(product.revenue)}
              </p>
            </div>
            <span className="shrink-0 text-xs font-bold text-slate-600 tabular-nums">
              {formatNumber(product.qty_sold)}
            </span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`${product.name}: ${formatNumber(product.qty_sold)} terjual`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
              style={{
                width: `${maxQuantity > 0 ? (product.qty_sold / maxQuantity) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReportAnalytics({
  dailyRevenue,
  topProducts,
  isLoading,
}: ReportAnalyticsProps) {
  const topFiveProducts = [...topProducts]
    .sort((a, b) => b.qty_sold - a.qty_sold)
    .slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-3">
        <div className="mb-4">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Tren Pendapatan Harian
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Grafik area interaktif · hover atau fokus titik untuk melihat nilai
          </p>
        </div>
        {isLoading ? (
          <div className="flex h-56 items-center justify-center text-sm text-slate-500">
            Memuat tren penjualan...
          </div>
        ) : (
          <DailyRevenueChart data={dailyRevenue} />
        )}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm xl:col-span-2">
        <div className="mb-4">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            5 Produk Terlaris
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Diurutkan berdasarkan jumlah item terjual pada periode aktif
          </p>
        </div>
        {isLoading ? (
          <div className="flex h-56 items-center justify-center text-sm text-slate-500">
            Memuat produk terlaris...
          </div>
        ) : (
          <TopProductsChart products={topFiveProducts} />
        )}
      </section>
    </div>
  );
}
