"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Barcode,
  Check,
  CircleDollarSign,
  CreditCard,
  Image as ImageIcon,
  Layers3,
  Package,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  X,
  Zap,
} from "lucide-react";
import { formatNumber, formatRupiah, LOW_STOCK_THRESHOLD } from "@/lib/utils/format";

export interface LandingProduct {
  id: number;
  category_id: number;
  category_name: string;
  code: string;
  name: string;
  image_url: string | null;
  price: number;
  stock: number;
  unit: string;
}

export interface LandingCategory {
  id: number;
  name: string;
}

interface LandingExperienceProps {
  products: LandingProduct[];
  categories: LandingCategory[];
  productCount: number;
  destination: string;
  isLoggedIn: boolean;
  copyrightYear: number;
}

function getStockBadge(stock: number) {
  if (stock <= 0) {
    return {
      label: "Habis",
      className: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: "Stok Menipis",
      className: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return {
    label: "Tersedia",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };
}

function ProductImage({
  product,
  large = false,
}: {
  product: LandingProduct;
  large?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  if (!product.image_url || hasError) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-100 text-emerald-700 ${
          large ? "min-h-64" : ""
        }`}
        aria-label={`Foto ${product.name} tidak tersedia`}
      >
        <div className="flex flex-col items-center gap-2">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-sm">
            {hasError ? (
              <ImageIcon className="h-7 w-7" />
            ) : (
              <Package className="h-7 w-7" />
            )}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            Foto produk
          </span>
        </div>
      </div>
    );
  }

  return (
    <Image
      src={product.image_url}
      alt={product.name}
      fill
      unoptimized
      sizes={large ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 25vw"}
      className="object-cover transition-transform duration-300 group-hover:scale-105"
      onError={() => setHasError(true)}
    />
  );
}

function ProductModal({
  product,
  destination,
  onClose,
}: {
  product: LandingProduct;
  destination: string;
  onClose: () => void;
}) {
  const stockBadge = getStockBadge(product.stock);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-bold tracking-widest text-emerald-700 uppercase">
              Detail produk
            </p>
            <h2
              id="product-modal-title"
              className="mt-1 text-lg font-extrabold text-slate-950"
            >
              Informasi lengkap
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-7">
          <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
            <ProductImage product={product} large />
          </div>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {product.category_name}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${stockBadge.className}`}
              >
                {stockBadge.label}
              </span>
            </div>
            <h3 className="mt-4 text-2xl font-extrabold leading-tight text-slate-950">
              {product.name}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              SKU <span className="font-semibold text-slate-700">{product.code}</span>
            </p>
            <p className="mt-6 text-3xl font-extrabold tracking-tight text-emerald-800 tabular-nums">
              {formatRupiah(product.price)}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Stok tersisa{" "}
              <span className="font-bold text-slate-900 tabular-nums">
                {formatNumber(product.stock)} {product.unit}
              </span>
            </p>
            <Link
              href={destination}
              className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
            >
              <ShoppingBag className="h-4 w-4" />
              Proses pembelian di kasir
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LandingExperience({
  products,
  categories,
  productCount,
  destination,
  isLoggedIn,
  copyrightYear,
}: LandingExperienceProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedProduct, setSelectedProduct] = useState<LandingProduct | null>(
    null
  );

  const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      activeCategory === null || product.category_id === activeCategory;
    const matchesSearch =
      !normalizedSearch ||
      [product.name, product.code, product.category_name].some((value) =>
        value.toLocaleLowerCase("id-ID").includes(normalizedSearch)
      );
    return matchesCategory && matchesSearch;
  });
  const shownProducts = filteredProducts.slice(0, visibleCount);
  const actionLabel = isLoggedIn ? "Buka Dashboard / Kasir" : "Masuk ke Sistem";

  return (
    <div className="min-h-screen overflow-hidden bg-[#fbfdfb] text-slate-900">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[760px] bg-[radial-gradient(ellipse_at_12%_8%,rgba(16,185,129,0.12),transparent_35%),radial-gradient(ellipse_at_85%_12%,rgba(148,163,184,0.18),transparent_35%),linear-gradient(180deg,#f7fcf9_0%,#fbfdfb_78%)]" />

      <header className="sticky top-4 z-50 mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-md sm:mx-6 sm:px-5 lg:mx-auto">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-950 no-underline"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Store className="h-5 w-5" />
          </span>
          <span className="text-sm font-extrabold tracking-tight sm:text-base">
            myStore <span className="text-emerald-700">POS</span>
          </span>
        </Link>
        <nav
          aria-label="Navigasi utama"
          className="order-3 flex w-full items-center justify-center gap-5 text-xs font-semibold text-slate-600 sm:order-none sm:w-auto sm:gap-6 sm:text-sm"
        >
          <a className="transition hover:text-emerald-700" href="#fitur">
            Fitur
          </a>
          <a className="transition hover:text-emerald-700" href="#katalog">
            Katalog
          </a>
          <a className="transition hover:text-emerald-700" href="#keunggulan">
            Keunggulan
          </a>
        </nav>
        <Link
          href={destination}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 sm:px-4 sm:text-sm"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <main className="relative">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-2 lg:gap-14 lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/60 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Lebih mudah menemukan produk toko
            </span>
            <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Belanja praktis,{" "}
              <span className="bg-gradient-to-r from-emerald-700 to-teal-500 bg-clip-text text-transparent">
                operasional toko
              </span>{" "}
              makin rapi.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Jelajahi produk pilihan toko dan lihat ketersediaan stok. Di
              baliknya, myStore POS membantu transaksi, inventori, dan laporan
              berjalan dalam satu sistem.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={destination}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-emerald-800"
              >
                Mulai Transaksi
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#katalog"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/60"
              >
                Lihat Katalog Produk
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-slate-200/80 pt-6">
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                  {productCount}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Produk tersedia
                </p>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                  {categories.length}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Kategori aktif
                </p>
              </div>
              <div className="inline-flex items-center gap-2 self-center rounded-full bg-white/80 px-3 py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200/80">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Stok diperbarui dari sistem
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-emerald-200/50 via-white to-slate-200/60 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xl shadow-slate-900/10 sm:p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Barcode className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Etalase toko</p>
                    <p className="text-[11px] text-slate-500">
                      Pilihan produk hari ini
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  {productCount} PRODUK
                </span>
              </div>
              {products[0] ? (
                <button
                  type="button"
                  onClick={() => setSelectedProduct(products[0])}
                  className="group mt-4 grid w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 text-left sm:grid-cols-[1fr_1.1fr]"
                >
                  <div className="group relative aspect-[4/3] overflow-hidden sm:aspect-auto sm:min-h-56">
                    <ProductImage product={products[0]} />
                  </div>
                  <div className="flex flex-col justify-center p-5 sm:p-6">
                    <span className="w-fit rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      {products[0].category_name}
                    </span>
                    <h2 className="mt-3 text-xl font-extrabold leading-tight text-slate-950">
                      {products[0].name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      SKU {products[0].code}
                    </p>
                    <p className="mt-4 text-2xl font-extrabold text-emerald-800 tabular-nums">
                      {formatRupiah(products[0].price)}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      Lihat detail produk <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ) : (
                <div className="mt-4 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm">
                    <Package className="h-7 w-7" />
                  </span>
                  <p className="mt-4 font-bold text-slate-800">
                    Etalase sedang disiapkan
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">
                    Produk toko akan tampil di sini setelah tersedia.
                  </p>
                </div>
              )}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-emerald-50/80 p-3">
                  <PackageCheck className="h-4 w-4 text-emerald-700" />
                  <p className="mt-2 text-[10px] font-semibold text-slate-600">
                    Stok tercatat
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50/80 p-3">
                  <CreditCard className="h-4 w-4 text-sky-700" />
                  <p className="mt-2 text-[10px] font-semibold text-slate-600">
                    Transaksi cepat
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/80 p-3">
                  <BarChart3 className="h-4 w-4 text-amber-700" />
                  <p className="mt-2 text-[10px] font-semibold text-slate-600">
                    Laporan jelas
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-lg sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Check className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-900">
                  Satu alur kerja
                </span>
                <span className="block text-[10px] text-slate-500">
                  dari katalog ke kasir
                </span>
              </span>
            </div>
          </div>
        </section>

        <section id="katalog" className="scroll-mt-28 border-y border-slate-200/70 bg-white/70 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <span className="text-xs font-extrabold tracking-[0.18em] text-emerald-700 uppercase">
                  Katalog Toko
                </span>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                  Temukan yang Anda cari
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  Jelajahi produk, bandingkan harga, dan cek ketersediaan stok
                  sebelum bertransaksi.
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {productCount} produk aktif
              </span>
            </div>

            <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <label className="relative block w-full lg:max-w-sm">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setVisibleCount(12);
                  }}
                  placeholder="Cari nama, SKU, atau kategori..."
                  aria-label="Cari produk"
                  className="h-12 w-full rounded-full border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100/70"
                />
              </label>
              <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory(null);
                    setVisibleCount(12);
                  }}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                    activeCategory === null
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                  }`}
                >
                  Semua
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(category.id);
                      setVisibleCount(12);
                    }}
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                      activeCategory === category.id
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            {shownProducts.length > 0 ? (
              <>
                <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {shownProducts.map((product) => {
                    const stockBadge = getStockBadge(product.stock);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
                      >
                        <div className="group relative aspect-[4/3] overflow-hidden bg-slate-100">
                          <ProductImage product={product} />
                          <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-sm backdrop-blur">
                            {product.category_name}
                          </span>
                          <span
                            className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-[10px] font-bold shadow-sm ${stockBadge.className}`}
                          >
                            {stockBadge.label}
                          </span>
                        </div>
                        <div className="p-4">
                          <p className="text-[11px] font-semibold tracking-wide text-slate-400">
                            SKU {product.code}
                          </p>
                          <h3 className="mt-1 truncate text-base font-bold text-slate-900">
                            {product.name}
                          </h3>
                          <div className="mt-4 flex items-end justify-between gap-2">
                            <span className="text-lg font-extrabold text-emerald-800 tabular-nums">
                              {formatRupiah(product.price)}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                              Stok {formatNumber(product.stock)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {shownProducts.length < filteredProducts.length && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((count) => count + 12)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
                    >
                      Tampilkan produk lainnya
                      <ArrowDownRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="mt-7 flex min-h-72 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 px-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                  <Package className="h-7 w-7" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-800">
                  {products.length === 0
                    ? "Belum ada produk di katalog"
                    : "Produk tidak ditemukan"}
                </h3>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  {products.length === 0
                    ? "Katalog akan terisi setelah produk aktif ditambahkan ke sistem toko."
                    : "Coba kata kunci lain atau pilih kategori yang berbeda."}
                </p>
                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setActiveCategory(null);
                    }}
                    className="mt-4 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                  >
                    Hapus filter
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <section id="fitur" className="scroll-mt-28 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div id="keunggulan" className="scroll-mt-28 max-w-2xl">
            <span className="text-xs font-extrabold tracking-[0.18em] text-emerald-700 uppercase">
              Keunggulan myStore POS
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Lebih tertata dari stok hingga transaksi
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Alur sederhana untuk pelanggan dan kontrol yang jelas untuk
              pemilik toko.
            </p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-6">
            <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-md md:col-span-4">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Zap className="h-5 w-5" />
                </span>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[10px] font-medium text-slate-500 shadow-xs">
                    <Barcode className="h-3.5 w-3.5 text-emerald-700" />
                    Scan barcode
                    <span className="ml-3 rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700">
                      F2
                    </span>
                  </div>
                </div>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                Kasir &amp; barcode cepat
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Cari produk, scan barcode, dan selesaikan transaksi dengan
                perhitungan otomatis.
              </p>
            </article>
            <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-md md:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <PackageCheck className="h-5 w-5" />
                </span>
                <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-[10px] shadow-xs">
                    <span className="font-semibold text-slate-600">Kopi susu</span>
                    <span className="ml-auto font-bold text-amber-700">Stok 8</span>
                  </div>
                  <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full w-1/3 rounded-full bg-amber-400" />
                  </div>
                </div>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                Stok real-time
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Pantau stok tersedia, peringatan stok menipis, dan perubahan
                inventori di satu tempat.
              </p>
            </article>
            <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-md md:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                  <BarChart3 className="h-5 w-5" />
                </span>
                <div className="flex h-20 items-end gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 pb-3 pt-2">
                  {[35, 54, 43, 74, 58, 88, 68].map((height, index) => (
                    <span
                      key={index}
                      className="w-3 rounded-t bg-gradient-to-t from-emerald-700 to-emerald-400"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                Laporan grafik penjualan
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Baca tren omzet dan performa produk melalui ringkasan visual
                yang mudah dipahami.
              </p>
            </article>
            <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-md md:col-span-4">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="flex items-center -space-x-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-emerald-100 text-emerald-700">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-violet-700">
                    <Layers3 className="h-4 w-4" />
                  </span>
                  <span className="ml-3 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-slate-600 shadow-sm">
                    Admin + Kasir
                  </span>
                </div>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                Multi-role Admin &amp; Kasir
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Hak akses terpisah menjaga pengelolaan toko dan aktivitas kasir
                tetap fokus serta terkontrol.
              </p>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
            <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-40" />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100">
                  <CircleDollarSign className="h-3.5 w-3.5" />
                  Siap untuk transaksi berikutnya
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Kelola toko dengan lebih percaya diri.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/80 sm:text-base">
                  Masuk ke sistem POS untuk memproses transaksi, mengelola
                  produk, dan memantau perkembangan toko Anda.
                </p>
              </div>
              <Link
                href={destination}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-50"
              >
                {actionLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-extrabold text-slate-800 no-underline"
          >
            <Store className="h-4 w-4 text-emerald-700" />
            myStore POS
          </Link>
          <span>
            &copy; {copyrightYear} myStore POS. Sistem kasir dan
            inventori toko.
          </span>
        </div>
      </footer>

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          destination={destination}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
