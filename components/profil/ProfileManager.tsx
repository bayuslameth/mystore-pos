"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, Shield, User } from "lucide-react";
import { getRoleLabel, type UserRole } from "@/lib/auth/roles";
import type { OwnProfileDTO } from "@/lib/services/user.service";
import {
  changeOwnPasswordSchema,
  updateOwnProfileSchema,
} from "@/lib/validations/user";
import { AlertBanner } from "@/components/ui/AlertBanner";

interface ProfileManagerProps {
  profile: OwnProfileDTO;
}

export function ProfileManager({ profile }: ProfileManagerProps) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileFeedback(null);

    const parsed = updateOwnProfileSchema.safeParse({ name, username });
    if (!parsed.success) {
      setProfileFeedback({
        type: "danger",
        message: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
      });
      return;
    }

    setIsProfileSubmitting(true);
    try {
      const response = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        data?: OwnProfileDTO;
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setProfileFeedback({
          type: "danger",
          message: payload.error ?? "Terjadi kesalahan. Silakan coba lagi.",
        });
        return;
      }

      if (payload.data) {
        setName(payload.data.name);
        setUsername(payload.data.username);
      }
      setProfileFeedback({
        type: "success",
        message: payload.message ?? "Profil berhasil diperbarui.",
      });
      router.refresh();
    } catch {
      setProfileFeedback({
        type: "danger",
        message: "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setIsProfileSubmitting(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordFeedback(null);

    const parsed = changeOwnPasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordFeedback({
        type: "danger",
        message:
          parsed.error.issues[0]?.message ?? "Data password tidak valid.",
      });
      return;
    }

    setIsPasswordSubmitting(true);
    try {
      const response = await fetch("/api/profil/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setPasswordFeedback({
          type: "danger",
          message: payload.error ?? "Terjadi kesalahan. Silakan coba lagi.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        message: payload.message ?? "Password berhasil diperbarui.",
      });
    } catch {
      setPasswordFeedback({
        type: "danger",
        message: "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setIsPasswordSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
          Profil Saya
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Perbarui informasi akun dan kata sandi pribadi Anda
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <User className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Informasi Profil
            </h2>
          </div>

          <div className="space-y-4 p-6">
            {profileFeedback && (
              <AlertBanner
                type={profileFeedback.type}
                message={profileFeedback.message}
                onDismiss={() => setProfileFeedback(null)}
              />
            )}

            <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Nama
                </label>
                <input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  disabled={isProfileSubmitting}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-username"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Username
                </label>
                <input
                  id="profile-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  maxLength={50}
                  disabled={isProfileSubmitting}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Role
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <Shield className="h-3.5 w-3.5" />
                  {getRoleLabel(profile.role as UserRole)}
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isProfileSubmitting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {isProfileSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    "Simpan Perubahan"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Password Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <KeyRound className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Ganti Password
            </h2>
          </div>

          <div className="space-y-4 p-6">
            {passwordFeedback && (
              <AlertBanner
                type={passwordFeedback.type}
                message={passwordFeedback.message}
                onDismiss={() => setPasswordFeedback(null)}
              />
            )}

            <form
              onSubmit={handlePasswordSubmit}
              noValidate
              className="space-y-4"
            >
              <PasswordField
                id="current-password"
                label="Password Saat Ini"
                value={currentPassword}
                onChange={setCurrentPassword}
                show={showPasswords}
                disabled={isPasswordSubmitting}
              />
              <PasswordField
                id="new-password"
                label="Password Baru"
                value={newPassword}
                onChange={setNewPassword}
                show={showPasswords}
                disabled={isPasswordSubmitting}
              />
              <PasswordField
                id="confirm-password"
                label="Konfirmasi Password Baru"
                value={confirmPassword}
                onChange={setConfirmPassword}
                show={showPasswords}
                disabled={isPasswordSubmitting}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswords((value) => !value)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  {showPasswords ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{showPasswords ? "Sembunyikan" : "Tampilkan"}</span>
                </button>

                <button
                  type="submit"
                  disabled={isPasswordSubmitting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {isPasswordSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    "Simpan Password"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  disabled: boolean;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  disabled,
}: PasswordFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={
          id === "current-password" ? "current-password" : "new-password"
        }
        maxLength={100}
        disabled={disabled}
        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:bg-slate-50"
      />
    </div>
  );
}
