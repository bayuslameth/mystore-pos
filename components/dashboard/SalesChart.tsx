"use client";

import {
  Chart,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
  type ChartOptions,
  type ChartData,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { DailyChartPoint } from "@/lib/services/dashboard.service";

Chart.register(
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler
);

interface SalesChartProps {
  data: DailyChartPoint[];
  label: string;
}

function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split("-");
  return `${parseInt(d, 10)} ${["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"][parseInt(m, 10)]}`;
}

export function SalesChart({ data, label }: SalesChartProps) {
  const labels = data.map((p) => formatShortDate(p.dateStr));
  const values = data.map((p) => p.total);

  const chartData: ChartData<"line"> = {
    labels,
    datasets: [
      {
        label,
        data: values,
        fill: true,
        tension: 0.38,
        backgroundColor: "rgba(5, 150, 105, 0.10)",
        borderColor: "#059669",
        borderWidth: 2.5,
        pointBackgroundColor: "#059669",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 3.5,
        pointHoverRadius: 6,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#0f172a",
        titleColor: "#94a3b8",
        bodyColor: "#ffffff",
        padding: 12,
        cornerRadius: 10,
        displayColors: false,
        callbacks: {
          label: (ctx) => {
            const val: number =
              typeof ctx.raw === "number" ? ctx.raw : Number(ctx.raw);
            return (
              "Rp " +
              new Intl.NumberFormat("id-ID", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }).format(val)
            );
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#64748b",
          font: { size: 11 },
          maxRotation: 45,
          minRotation: 0,
        },
      },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: {
          color: "rgba(148, 163, 184, 0.16)",
        },
        ticks: {
          color: "#64748b",
          font: { size: 11 },
          callback: (val) => {
            const n = typeof val === "number" ? val : Number(val);
            if (n >= 1_000_000)
              return (
                "Rp " +
                new Intl.NumberFormat("id-ID").format(n / 1_000_000) +
                "jt"
              );
            if (n >= 1_000)
              return (
                "Rp " +
                new Intl.NumberFormat("id-ID").format(n / 1_000) +
                "rb"
              );
            return "Rp " + new Intl.NumberFormat("id-ID").format(n);
          },
        },
      },
    },
  };

  return (
    <div className="relative h-64 w-full">
      <Line data={chartData} options={options} />
    </div>
  );
}
