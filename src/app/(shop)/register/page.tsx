"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthShell, { SignedInNotice } from "@/components/AuthShell";
import EmailOtpForm from "@/components/EmailOtpForm";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { ArrowRightIcon, CheckIcon, EyeIcon, EyeOffIcon } from "@/components/Icons";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { ApiError } from "@/lib/api";
import { safeRedirectTarget } from "@/lib/safeRedirect";

export default function RegisterPage() {
  const { register, user: loggedInUser } = useAuth();
  const { tr } = usePreferences();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(60);
  const [otpExpiryMinutes, setOtpExpiryMinutes] = useState(15);

  if (loggedInUser) {
    return (
      <AuthShell
        mode="register"
        showSwitcher={false}
        title={tr("Anda sudah masuk", "You are signed in")}
        subtitle={tr(
          "Akun Anda sudah aktif dan siap digunakan untuk memesan seragam.",
          "Your account is active and ready to use for uniform orders.",
        )}
      >
        <SignedInNotice user={loggedInUser} />
      </AuthShell>
    );
  }

  if (pendingEmail) {
    return (
      <AuthShell
        mode="register"
        showSwitcher={false}
        title={tr("Verifikasi email Anda", "Verify your email")}
        subtitle={tr(
          "Kami telah mengirim kode 6 digit ke email Anda. Masukkan kode di bawah untuk mengaktifkan akun.",
          "We sent a 6-digit code to your inbox. Enter it below to activate your account.",
        )}
      >
        <EmailOtpForm
          email={pendingEmail}
          initialCooldown={otpCooldown}
          expiresInMinutes={otpExpiryMinutes}
          onVerified={(u) => {
            const next =
              typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get("next")
                : null;
            window.location.href = next
              ? safeRedirectTarget(next)
              : u.isAdmin
                ? "/admin"
                : "/akun";
          }}
          onBack={() => {
            setPendingEmail(null);
            setError(null);
          }}
        />
      </AuthShell>
    );
  }

  const hasMinLength = password.length >= 8;
  const confirmTouched = confirm.length > 0;
  const passwordsMatch = confirmTouched && password === confirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      return setError(
        tr("Kata sandi minimal 8 karakter.", "Password must be at least 8 characters."),
      );
    }
    if (password !== confirm) {
      return setError(tr("Konfirmasi kata sandi tidak cocok.", "Passwords do not match."));
    }

    setLoading(true);
    try {
      const res = await register(name, email, password);
      if (res.requiresVerification) {
        setPendingEmail(res.email || email.trim().toLowerCase());
        setOtpCooldown(res.cooldownSeconds ?? 60);
        setOtpExpiryMinutes(res.expiresInMinutes ?? 15);
        return;
      }
      const next =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const qs = new URLSearchParams({ registered: "1" });
      if (next) qs.set("next", safeRedirectTarget(next));
      router.push(`/login?${qs.toString()}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal mendaftar. Silakan coba lagi.", "Registration failed. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="register"
      title={tr("Buat akun baru", "Create an account")}
      subtitle={tr(
        "Simpan riwayat pesanan seragam dan pantau status pembayaran lebih mudah.",
        "Keep your uniform order history and track payment updates in one place.",
      )}
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="register-name" className="block text-sm font-medium text-ink">
              {tr("Nama lengkap", "Full name")}
            </label>
            <input
              id="register-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr("Nama lengkap Anda", "Your full name")}
              required
              autoComplete="name"
              className="auth-surface-field h-12 w-full rounded-xl border border-neutral-200 bg-[#faf9f6] px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-email" className="block text-sm font-medium text-ink">
              Email
            </label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tr("nama@email.com", "you@email.com")}
              required
              autoComplete="email"
              className="auth-surface-field h-12 w-full rounded-xl border border-neutral-200 bg-[#faf9f6] px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-password" className="block text-sm font-medium text-ink">
              {tr("Kata sandi", "Password")}
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tr("Minimal 8 karakter", "At least 8 characters")}
                required
                minLength={8}
                autoComplete="new-password"
                className="auth-surface-field h-12 w-full rounded-xl border border-neutral-200 bg-[#faf9f6] pl-4 pr-12 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? tr("Sembunyikan kata sandi", "Hide password")
                    : tr("Tampilkan kata sandi", "Show password")
                }
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </button>
            </div>
            <p
              className={`flex items-center gap-1.5 text-xs transition-colors ${
                hasMinLength ? "text-emerald-700" : "text-muted"
              }`}
            >
              <CheckIcon className={`h-3.5 w-3.5 ${hasMinLength ? "opacity-100" : "opacity-35"}`} />
              <span>{tr("Minimal 8 karakter", "At least 8 characters")}</span>
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-confirm" className="block text-sm font-medium text-ink">
              {tr("Konfirmasi kata sandi", "Confirm password")}
            </label>
            <div className="relative">
              <input
                id="register-confirm"
                type={showConfirm ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={tr("Ulangi kata sandi", "Re-enter password")}
                required
                autoComplete="new-password"
                className="auth-surface-field h-12 w-full rounded-xl border border-neutral-200 bg-[#faf9f6] pl-4 pr-12 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm
                    ? tr("Sembunyikan konfirmasi kata sandi", "Hide confirm password")
                    : tr("Tampilkan konfirmasi kata sandi", "Show confirm password")
                }
                aria-pressed={showConfirm}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:text-ink"
              >
                {showConfirm ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </button>
            </div>
            {confirmTouched && (
              <p
                className={`text-xs ${
                  passwordsMatch ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {passwordsMatch
                  ? tr("Kata sandi cocok", "Passwords match")
                  : tr("Belum sama dengan kata sandi di atas", "Does not match password above")}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="hp-btn-primary group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-55"
          >
            {loading ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
                />
                <span>{tr("Membuat akun...", "Creating account...")}</span>
              </>
            ) : (
              <>
                <span>{tr("Buat akun", "Create account")}</span>
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <GoogleSignInButton
          mode="signup"
          onSuccess={(u) => {
            const next =
              typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get("next")
                : null;
            window.location.href = next
              ? safeRedirectTarget(next)
              : u.isAdmin
                ? "/admin"
                : "/akun";
          }}
          onError={(msg) => setError(msg)}
        />

        <p className="pt-1 text-center text-sm text-muted">
          {tr("Sudah punya akun?", "Already have an account?")}{" "}
          <Link
            href="/login"
            className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-ink"
          >
            {tr("Masuk di sini", "Sign in here")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
