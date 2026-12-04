"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Image as ImageIcon,
  Info,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CategoryOption,
  PaginatedResult,
} from "@/lib/services/category.service";
import type { ProductDTO } from "@/lib/services/product.service";
import {
  formatNumber,
  formatRupiah,
  getStockStatus,
} from "@/lib/utils/format";
import { productSchema } from "@/lib/validations/product";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";

interface ProductManagerProps {
  initialData: PaginatedResult<ProductDTO>;
  categories: CategoryOption[];
  initialSearch: string;
  initialCategoryId: number;
}

interface ProductFormState {
  category_id: string;
  code: string;
  name: string;
  image_url: string;
  price: string;
  stock: string;
  unit: string;
  is_active: boolean;
}

const MAX_UPLOAD_SIZE_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function ProductTableThumb({
  imageUrl,
  name,
}: {
  imageUrl: string | null;
  name: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (!imageUrl || hasError) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-100 text-slate-400">
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={name}
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function ProductManager({
  initialData,
  categories,
  initialSearch,
  initialCategoryId,
}: ProductManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState(
    initialCategoryId > 0 ? String(initialCategoryId) : ""
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductDTO | null>(null);
  const [formState, setFormState] = useState<ProductFormState>({
    category_id: categories[0] ? String(categories[0].id) : "",
    code: "",
    name: "",
    image_url: "",
    price: "",
    stock: "0",
    unit: "pcs",
    is_active: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<ProductDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(
    search: string,
    category: string,
    page: number
  ) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/produk?${query}` : "/produk");
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithParams(searchInput, categoryFilter, 1);
  }

  function handleCategoryChange(nextCategory: string) {
    setCategoryFilter(nextCategory);
    navigateWithParams(searchInput, nextCategory, 1);
  }

  function handleResetFilters() {
    setSearchInput("");
    setCategoryFilter("");
    navigateWithParams("", "", 1);
  }

  function openCreateModal() {
    setEditingItem(null);
    setFormState({
      category_id: categories[0] ? String(categories[0].id) : "",
      code: "",
      name: "",
      image_url: "",
      price: "",
      stock: "0",
      unit: "pcs",
      is_active: true,
    });
    setFormError(null);
    setImagePreviewError(false);
    setIsFormOpen(true);
  }

  function openEditModal(item: ProductDTO) {
    setEditingItem(item);
    setFormState({
      category_id: String(item.category_id),
      code: item.code,
      name: item.name,
      image_url: item.image_url ?? "",
      price: String(item.price),
      stock: String(item.stock),
      unit: item.unit,
      is_active: item.is_active,
    });
    setFormError(null);
    setImagePreviewError(false);
    setIsFormOpen(true);
  }

  async function handleImageFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFormError(null);

    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      setFormError("Format gambar harus JPG, JPEG, PNG, atau WEBP.");
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setFormError("Ukuran gambar maksimal 3 MB.");
      return;
    }

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/produk/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        setFormError(payload.error ?? "Gagal mengunggah gambar produk.");
        return;
      }

      setImagePreviewError(false);
      setFormState((prev) => ({
        ...prev,
        image_url: payload.url ?? "",
      }));
    } catch {
      setFormError("Gagal mengunggah gambar produk. Silakan coba lagi.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = productSchema.safeParse({
      category_id: formState.category_id,
      code: formState.code,
      name: formState.name,
      image_url: formState.image_url,
      price: formState.price,
      stock: formState.stock,
      unit: formState.unit,
      is_active: formState.is_active,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data produk tidak valid."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = editingItem
        ? `/api/produk/${editingItem.id}`
        : "/api/produk";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan produk.");
        setIsSubmitting(false);
        return;
      }

      setIsFormOpen(false);
      setIsSubmitting(false);
      setFeedback({
        type: "success",
        message:
          payload.message ??
          (editingItem
            ? "Produk berhasil diperbarui."
            : "Produk berhasil ditambahkan."),
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/produk/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus produk.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Produk berhasil dihapus.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setDeleteError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsDeleting(false);
    }
  }

  const hasActiveFilter = Boolean(initialSearch || initialCategoryId > 0);
  const trimmedImageUrl = formState.image_url.trim();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Produk
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Kelola master data produk, foto katalog, harga, dan stok
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={categories.length === 0}
          title={
            categories.length === 0
              ? "Tambahkan kategori terlebih dahulu"
              : "Tambah produk baru"
          }
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {categories.length === 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <Info className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            Belum ada kategori. Silakan buat kategori terlebih dahulu sebelum
            menambahkan produk.
          </span>
        </div>
      )}

      <AlertBanner
        type={feedback?.type ?? "success"}
        message={feedback?.message ?? null}
        onDismiss={() => setFeedback(null)}
      />

      {/* Filter & Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 p-4 sm:px-6">
          <form
            onSubmit={handleFilterSubmit}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kode atau nama produk..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter kategori"
              value={categoryFilter}
              onChange={(e) => handleCategoryChange(e.target.value)}
              disabled={isPending}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-medium text-slate-700 transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
            >
              <option value="">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
            >
              Cari
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </form>
        </div>

        <div className="p-4 sm:p-6">
          {isPending ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="mb-2 h-7 w-7 animate-spin text-emerald-600" />
              <p className="text-sm text-slate-500">Memuat data produk...</p>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
              <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Package className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {hasActiveFilter
                  ? "Produk tidak ditemukan."
                  : "Belum ada produk."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Harga</th>
                    <th className="px-4 py-3">Stok</th>
                    <th className="px-4 py-3">Satuan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="w-40 rounded-r-xl px-4 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {initialData.items.map((item, idx) => {
                    const rowNumber =
                      (initialData.page - 1) * initialData.pageSize + idx + 1;
                    const stockStatus = getStockStatus(item.stock);

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {rowNumber}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <ProductTableThumb
                              key={`${item.id}-${item.image_url ?? "none"}`}
                              imageUrl={item.image_url}
                              name={item.name}
                            />
                            <span className="font-semibold text-slate-900">
                              {item.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <code className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                            {item.code}
                          </code>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {item.category_name}
                        </td>
                        <td className="px-4 py-3.5 font-bold whitespace-nowrap text-slate-900 tabular-nums">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 tabular-nums">
                              {formatNumber(item.stock)}
                            </span>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stockStatus.badgeClass}`}
                            >
                              {stockStatus.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {item.unit}
                        </td>
                        <td className="px-4 py-3.5">
                          {item.is_active ? (
                            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                              Nonaktif
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Edit produk"
                              className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingItem(item);
                              }}
                              title="Hapus produk"
                              className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/50 px-2.5 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-100 active:scale-[0.98]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            currentPage={initialData.page}
            totalPages={initialData.totalPages}
            totalItems={initialData.totalItems}
            pageSize={initialData.pageSize}
            onPageChange={(nextPage) =>
              navigateWithParams(
                initialSearch,
                initialCategoryId > 0 ? String(initialCategoryId) : "",
                nextPage
              )
            }
            disabled={isPending}
          />
        </div>
      </div>

      {/* Modal Tambah / Edit Produk */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Produk" : "Tambah Produk"}
        onClose={() =>
          !isSubmitting && !isUploadingImage && setIsFormOpen(false)
        }
        size="lg"
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="max-h-[75vh] space-y-4 overflow-y-auto px-6 py-5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Gambar Produk (Upload / URL + Preview) */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">
                  Gambar Produk{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (Opsional)
                  </span>
                </span>
                {trimmedImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreviewError(false);
                      setFormState((prev) => ({ ...prev, image_url: "" }));
                    }}
                    disabled={isSubmitting || isUploadingImage}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Hapus Gambar</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {/* Preview */}
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  {trimmedImageUrl && !imagePreviewError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={trimmedImageUrl}
                      alt={formState.name || "Preview produk"}
                      onError={() => setImagePreviewError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-slate-400">
                      <ImageIcon className="h-7 w-7" />
                      <span className="text-[10px] font-medium">
                        {imagePreviewError ? "Gagal muat" : "No image"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.98] ${
                        isSubmitting || isUploadingImage
                          ? "pointer-events-none opacity-60"
                          : ""
                      }`}
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Mengunggah...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload Gambar</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImageFileChange}
                        disabled={isSubmitting || isUploadingImage}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-[11px] text-slate-400">
                      JPG, PNG, WEBP · Maks. 3 MB
                    </span>
                  </div>

                  <div>
                    <label htmlFor="productImageUrl" className="sr-only">
                      URL Gambar Produk
                    </label>
                    <input
                      id="productImageUrl"
                      type="text"
                      placeholder="Atau masukkan URL gambar (https://...)"
                      value={formState.image_url}
                      onChange={(e) => {
                        setImagePreviewError(false);
                        setFormState((prev) => ({
                          ...prev,
                          image_url: e.target.value,
                        }));
                      }}
                      maxLength={500}
                      disabled={isSubmitting || isUploadingImage}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="productCode"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Kode Produk <span className="text-rose-500">*</span>
                </label>
                <input
                  id="productCode"
                  type="text"
                  placeholder="Contoh: BRG-001"
                  value={formState.code}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, code: e.target.value }))
                  }
                  maxLength={50}
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="productCategory"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Kategori <span className="text-rose-500">*</span>
                </label>
                <select
                  id="productCategory"
                  value={formState.category_id}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      category_id: e.target.value,
                    }))
                  }
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="productName"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Nama Produk <span className="text-rose-500">*</span>
              </label>
              <input
                id="productName"
                type="text"
                placeholder="Contoh: Kopi Susu Botol 250ml"
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                maxLength={150}
                disabled={isSubmitting}
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="productPrice"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Harga (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="productPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={formState.price}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, price: e.target.value }))
                  }
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 tabular-nums focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="productStock"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Stok <span className="text-rose-500">*</span>
                </label>
                <input
                  id="productStock"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={formState.stock}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, stock: e.target.value }))
                  }
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 tabular-nums focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="productUnit"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Satuan <span className="text-rose-500">*</span>
                </label>
                <input
                  id="productUnit"
                  type="text"
                  list="productUnitOptions"
                  placeholder="pcs / kg / liter / box"
                  value={formState.unit}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, unit: e.target.value }))
                  }
                  maxLength={30}
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
                <datalist id="productUnitOptions">
                  <option value="pcs" />
                  <option value="kg" />
                  <option value="liter" />
                  <option value="box" />
                  <option value="pack" />
                </datalist>
              </div>
            </div>

            <div className="sm:max-w-xs">
              <label
                htmlFor="productStatus"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="productStatus"
                value={formState.is_active ? "active" : "inactive"}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    is_active: e.target.value === "active",
                  }))
                }
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              disabled={isSubmitting || isUploadingImage}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan"
              )}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Hapus Produk"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus produk "${deletingItem.name}" (${deletingItem.code})? Jika produk sudah memiliki riwayat transaksi, produk akan dinonaktifkan.`
            : ""
        }
        confirmLabel="Hapus"
        confirmVariant="danger"
        isLoading={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => !isDeleting && setDeletingItem(null)}
      />
    </div>
  );
}
