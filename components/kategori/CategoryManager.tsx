"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
} from "lucide-react";
import type {
  CategoryDTO,
  PaginatedResult,
} from "@/lib/services/category.service";
import { formatDateTime } from "@/lib/utils/format";
import { categorySchema } from "@/lib/validations/category";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";

interface CategoryManagerProps {
  initialData: PaginatedResult<CategoryDTO>;
  initialSearch: string;
}

export function CategoryManager({
  initialData,
  initialSearch,
}: CategoryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryDTO | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<CategoryDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(search: string, page: number) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/kategori?${query}` : "/kategori");
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithParams(searchInput, 1);
  }

  function handleResetSearch() {
    setSearchInput("");
    navigateWithParams("", 1);
  }

  function openCreateModal() {
    setEditingItem(null);
    setCategoryName("");
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(item: CategoryDTO) {
    setEditingItem(item);
    setCategoryName(item.name);
    setFormError(null);
    setIsFormOpen(true);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = categorySchema.safeParse({ name: categoryName });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Nama kategori tidak valid."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = editingItem
        ? `/api/kategori/${editingItem.id}`
        : "/api/kategori";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: parsed.data.name }),
      });

      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan kategori.");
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
            ? "Kategori berhasil diperbarui."
            : "Kategori berhasil ditambahkan."),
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
      const response = await fetch(`/api/kategori/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus kategori.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Kategori berhasil dihapus.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setDeleteError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Kategori
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Kelola daftar kategori produk toko agar mudah dicari kasir
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      <AlertBanner
        type={feedback?.type ?? "success"}
        message={feedback?.message ?? null}
        onDismiss={() => setFeedback(null)}
      />

      {/* Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 p-4 sm:px-6">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama kategori..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
            >
              Cari
            </button>

            {initialSearch && (
              <button
                type="button"
                onClick={handleResetSearch}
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
              <p className="text-sm text-slate-500">Memuat data kategori...</p>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
              <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Tags className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {initialSearch
                  ? "Kategori tidak ditemukan."
                  : "Belum ada kategori."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="w-16 rounded-l-xl px-4 py-3">No</th>
                    <th className="px-4 py-3">Nama Kategori</th>
                    <th className="px-4 py-3">Dibuat</th>
                    <th className="px-4 py-3">Diperbarui</th>
                    <th className="w-40 rounded-r-xl px-4 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {initialData.items.map((item, idx) => {
                    const rowNumber =
                      (initialData.page - 1) * initialData.pageSize + idx + 1;
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                          {rowNumber}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {item.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                          {formatDateTime(item.updated_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Edit kategori"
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
                              title="Hapus kategori"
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
              navigateWithParams(initialSearch, nextPage)
            }
            disabled={isPending}
          />
        </div>
      </div>

      {/* Modal Tambah / Edit Kategori */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Kategori" : "Tambah Kategori"}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="px-6 py-5">
            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}
            <div>
              <label
                htmlFor="categoryName"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Nama Kategori <span className="text-rose-500">*</span>
              </label>
              <input
                id="categoryName"
                type="text"
                placeholder="Contoh: Minuman"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                maxLength={100}
                disabled={isSubmitting}
                autoFocus
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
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
        title="Hapus Kategori"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus kategori "${deletingItem.name}"?`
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
