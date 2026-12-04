"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { getRoleLabel, ROLES, type UserRole } from "@/lib/auth/roles";
import type { PaginatedResult } from "@/lib/services/category.service";
import type { UserDTO } from "@/lib/services/user.service";
import { formatDateTime } from "@/lib/utils/format";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
} from "@/lib/validations/user";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ModalShell } from "@/components/ui/ModalShell";
import { Pagination } from "@/components/ui/Pagination";

interface UserManagerProps {
  initialData: PaginatedResult<UserDTO>;
  initialSearch: string;
}

interface UserFormState {
  name: string;
  username: string;
  password: string;
  role: UserRole;
}

export function UserManager({ initialData, initialSearch }: UserManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Form Add/Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UserDTO | null>(null);
  const [formState, setFormState] = useState<UserFormState>({
    name: "",
    username: "",
    password: "",
    role: ROLES.KASIR,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset Password modal state
  const [resetTarget, setResetTarget] = useState<UserDTO | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Delete modal state
  const [deletingItem, setDeletingItem] = useState<UserDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function navigateWithParams(search: string, page: number) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/pengguna?${query}` : "/pengguna");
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
    setFormState({
      name: "",
      username: "",
      password: "",
      role: ROLES.KASIR,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(item: UserDTO) {
    setEditingItem(item);
    setFormState({
      name: item.name,
      username: item.username,
      password: "",
      role: item.role,
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function openResetPasswordModal(item: UserDTO) {
    setResetTarget(item);
    setNewPassword("");
    setConfirmPassword("");
    setResetError(null);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (editingItem) {
      const parsed = updateUserSchema.safeParse({
        name: formState.name,
        username: formState.username,
        role: formState.role,
      });
      if (!parsed.success) {
        setFormError(
          parsed.error.issues[0]?.message ?? "Data pengguna tidak valid."
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const response = await fetch(`/api/pengguna/${editingItem.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        const payload = (await response.json()) as {
          message?: string;
          error?: string;
        };

        if (!response.ok) {
          setFormError(payload.error ?? "Gagal memperbarui pengguna.");
          setIsSubmitting(false);
          return;
        }

        setIsFormOpen(false);
        setIsSubmitting(false);
        setFeedback({
          type: "success",
          message: payload.message ?? "Pengguna berhasil diperbarui.",
        });
        startTransition(() => router.refresh());
      } catch {
        setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
        setIsSubmitting(false);
      }
      return;
    }

    const parsed = createUserSchema.safeParse(formState);
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Data pengguna tidak valid."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/pengguna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menambahkan pengguna.");
        setIsSubmitting(false);
        return;
      }

      setIsFormOpen(false);
      setIsSubmitting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Pengguna berhasil ditambahkan.",
      });
      startTransition(() => router.refresh());
    } catch {
      setFormError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  }

  async function handleResetPasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) return;
    setResetError(null);

    const parsed = resetPasswordSchema.safeParse({
      password: newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setResetError(
        parsed.error.issues[0]?.message ?? "Password baru tidak valid."
      );
      return;
    }

    setIsResetting(true);
    try {
      const response = await fetch(
        `/api/pengguna/${resetTarget.id}/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        }
      );
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setResetError(payload.error ?? "Gagal mereset password.");
        setIsResetting(false);
        return;
      }

      setResetTarget(null);
      setIsResetting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Password berhasil direset.",
      });
      startTransition(() => router.refresh());
    } catch {
      setResetError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsResetting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/pengguna/${deletingItem.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setDeleteError(payload.error ?? "Gagal menghapus pengguna.");
        setIsDeleting(false);
        return;
      }

      setDeletingItem(null);
      setIsDeleting(false);
      setFeedback({
        type: "success",
        message: payload.message ?? "Pengguna berhasil dihapus.",
      });
      startTransition(() => router.refresh());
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
            Pengguna
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Kelola akun Admin dan Kasir serta pengaturan ulang password
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Pengguna</span>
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
                placeholder="Cari nama atau username..."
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
              <p className="text-sm text-slate-500">Memuat data pengguna...</p>
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
              <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Users className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {initialSearch
                  ? "Pengguna tidak ditemukan."
                  : "Belum ada pengguna."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="w-14 rounded-l-xl px-4 py-3">No</th>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Dibuat</th>
                    <th className="px-4 py-3">Diperbarui</th>
                    <th className="w-64 rounded-r-xl px-4 py-3 text-right">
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
                        <td className="px-4 py-3.5">
                          <code className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            @{item.username}
                          </code>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              item.role === ROLES.ADMIN
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-sky-200 bg-sky-50 text-sky-700"
                            }`}
                          >
                            {getRoleLabel(item.role)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                          {formatDateTime(item.updated_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openResetPasswordModal(item)}
                              className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 text-xs font-semibold text-amber-800 transition-all hover:bg-amber-100 active:scale-[0.98]"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>Reset</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingItem(item);
                              }}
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

      {/* Modal Tambah / Edit Pengguna */}
      <ModalShell
        isOpen={isFormOpen}
        title={editingItem ? "Edit Pengguna" : "Tambah Pengguna"}
        onClose={() => !isSubmitting && setIsFormOpen(false)}
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="space-y-4 px-6 py-5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="userName"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Nama <span className="text-rose-500">*</span>
              </label>
              <input
                id="userName"
                type="text"
                placeholder="Masukkan nama lengkap"
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                maxLength={100}
                disabled={isSubmitting}
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="userUsername"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Username <span className="text-rose-500">*</span>
              </label>
              <input
                id="userUsername"
                type="text"
                placeholder="Minimal 3 karakter (huruf/angka/._-)"
                value={formState.username}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    username: e.target.value,
                  }))
                }
                maxLength={50}
                disabled={isSubmitting}
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>

            {!editingItem && (
              <div>
                <label
                  htmlFor="userPassword"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                <input
                  id="userPassword"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={formState.password}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  disabled={isSubmitting}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="userRole"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Role <span className="text-rose-500">*</span>
              </label>
              <select
                id="userRole"
                value={String(formState.role)}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    role:
                      Number(e.target.value) === ROLES.ADMIN
                        ? ROLES.ADMIN
                        : ROLES.KASIR,
                  }))
                }
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              >
                <option value={ROLES.ADMIN}>Admin</option>
                <option value={ROLES.KASIR}>Kasir</option>
              </select>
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

      {/* Modal Reset Password */}
      <ModalShell
        isOpen={Boolean(resetTarget)}
        title={`Reset Password — ${resetTarget?.name ?? ""}`}
        onClose={() => !isResetting && setResetTarget(null)}
      >
        <form onSubmit={handleResetPasswordSubmit} noValidate>
          <div className="space-y-4 px-6 py-5">
            {resetError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{resetError}</span>
              </div>
            )}
            <p className="text-xs leading-relaxed text-slate-500">
              Masukkan password baru untuk akun{" "}
              <strong className="text-slate-800">@{resetTarget?.username}</strong>.
              Password akan disimpan dalam bentuk hash yang aman.
            </p>
            <div>
              <label
                htmlFor="resetNewPass"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Password Baru <span className="text-rose-500">*</span>
              </label>
              <input
                id="resetNewPass"
                type="password"
                placeholder="Minimal 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isResetting}
                autoFocus
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>
            <div>
              <label
                htmlFor="resetConfirmPass"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Konfirmasi Password Baru <span className="text-rose-500">*</span>
              </label>
              <input
                id="resetConfirmPass"
                type="password"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isResetting}
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              disabled={isResetting}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isResetting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-slate-950 shadow-xs transition-all hover:bg-amber-600 active:scale-[0.98] disabled:opacity-60"
            >
              {isResetting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Hapus Pengguna"
        message={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus pengguna "${deletingItem.name}" (@${deletingItem.username})?`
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
