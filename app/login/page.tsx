import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Receipt,
  ShieldCheck,
  Store,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="grid min-h-screen bg-slate-50/80 lg:grid-cols-2">
      {/* Left Side: Login Form */}
      <section className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-slate-900 no-underline"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </span>
            <span className="text-base font-extrabold tracking-tight">
              myStore <span className="text-emerald-600">POS</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Beranda</span>
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Masuk ke akun
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Gunakan username dan password yang diberikan oleh admin toko.
              </p>
            </div>

            <Suspense
              fallback={
                <div className="py-6 text-center text-sm text-slate-400">
                  Memuat formulir...
                </div>
              }
            >
              <LoginForm />
            </Suspense>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 lg:text-left">
          &copy; {new Date().getFullYear()} myStore Web POS &middot; Sistem Kasir
          &amp; Inventori Toko
        </p>
      </section>

      {/* Right Side: Deep Emerald Branding Panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 backdrop-blur-xs">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            <span>Akses Terenkripsi Role-Based</span>
          </span>
        </div>

        <div className="relative my-auto max-w-lg space-y-8">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight leading-[1.15]">
              Siap melayani pembeli berikutnya dengan lebih cepat.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-emerald-100/80">
              Satu workspace terpadu untuk transaksi meja kasir, kontrol stok
              real-time, dan rekap penjualan harian toko Anda.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xs">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <Receipt className="h-5 w-5" />
              </div>
              <div className="mt-3 text-lg font-bold tracking-tight tabular-nums">
                58 / 80 mm &amp; A4
              </div>
              <div className="mt-0.5 text-xs text-emerald-100/70">
                Cetak struk multi-format siap pakai
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xs">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div className="mt-3 text-lg font-bold tracking-tight">
                Stok &amp; Laporan Live
              </div>
              <div className="mt-0.5 text-xs text-emerald-100/70">
                Sinkronisasi otomatis tiap transaksi
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-4 text-xs text-emerald-200/75">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Dashboard Admin &amp; Kasir
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Audit Void Transaksi
          </span>
        </div>
      </aside>
    </div>
  );
}
