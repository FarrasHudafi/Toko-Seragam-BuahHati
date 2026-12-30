"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AuthShell, { SignedInNotice } from "@/components/AuthShell";
import EmailOtpForm from "@/components/EmailOtpForm";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { ArrowRightIcon, CheckCircleIcon, EyeIcon, EyeOffIcon } from "@/components/Icons";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { ApiError, type User } from "@/lib/api";
import { safeRedirectTarget } from "@/lib/safeRedirect";

function RegisteredBanner() {
  const sp = useSearchParams();
  const { tr } = usePreferences();
  if (sp.get("registered") !== "1") return null;
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
      <span>
        {tr(
          "Akun berhasil dibuat. Silakan masuk dengan email dan kata sandi Anda.",
          "Account created. Sign in with your email and password.",
        )}
      </span>
    </div>
  );
}

export default function LoginPage() {
  const { login, user: loggedInUser } = useAuth();
  const { tr } = usePreferences();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(60);

  if (loggedInUser) {
    return (
      <AuthShell
        mode="login"
        showSwitcher={false}
        title={tr("Anda sudah masuk", "You are signed in")}
        subtitle={tr(
          "Kelola pesanan, alamat, atau unduh faktur PDF dari akun Anda.",
          "Manage your orders, address, or download PDF invoices from your account.",
        )}
      >
        <SignedInNotice user={loggedInUser} />
      </AuthShell>
    );
  }

  function redirectAfterLogin(signedInUser?: User) {
    const next =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("next")
        : null;
    if (next) {
      window.location.href = safeRedirectTarget(next);
      return;
    }
    window.location.href = signedInUser?.isAdmin ? "/admin" : "/akun";
  }

  if (unverifiedEmail) {
    return (
      <AuthShell
        mode="login"
        showSwitcher={false}
        title={tr("Verifikasi email Anda", "Verify your email")}
        subtitle={tr(
          "Akun Anda belum terverifikasi. Masukkan kode 6 digit yang kami kirim ke email Anda.",
          "Your email is not verified yet. Enter the 6-digit code sent to your inbox.",
        )}
      >
        <EmailOtpForm
          email={unverifiedEmail}
          initialCooldown={otpCooldown}
          onVerified={(u) => redirectAfterLogin(u)}
          onBack={() => {
            setUnverifiedEmail(null);
            setError(null);
          }}
          backLabel={tr("Kembali", "Back")}
        />
      </AuthShell>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const signedIn = await login(email, password);
      redirectAfterLogin(signedIn);
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        const targetEmail =
          typeof err.data?.email === "string" && err.data.email
            ? err.data.email
            : email.trim().toLowerCase();
        const cooldownVal = Number(err.data?.cooldownSeconds);
        setOtpCooldown(Number.isFinite(cooldownVal) && cooldownVal >= 0 ? cooldownVal : 60);
        setUnverifiedEmail(targetEmail);
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal masuk. Periksa email dan kata sandi Anda.", "Sign in failed. Check your email and password."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="login"
      title={tr("Selamat datang kembali", "Welcome back")}
      subtitle={tr(
        "Masuk untuk melihat riwayat pesanan dan mengunduh faktur PDF.",
        "Sign in to view your order history and download PDF invoices.",
      )}
    >
      <div className="space-y-5">
        <Suspense fallback={null}>
          <RegisteredBanner />
        </Suspense>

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
            <label htmlFor="login-email" className="block text-sm font-medium text-ink">
              Email
            </label>
            <input
              id="login-email"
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
            <label htmlFor="login-password" className="block text-sm font-medium text-ink">
              {tr("Kata sandi", "Password")}
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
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
                <span>{tr("Memproses...", "Signing in...")}</span>
              </>
            ) : (
              <>
                <span>{tr("Masuk", "Sign in")}</span>
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <GoogleSignInButton
          mode="signin"
          onSuccess={(u) => redirectAfterLogin(u)}
          onError={(msg) => setError(msg)}
        />

        <p className="pt-1 text-center text-sm text-muted">
          {tr("Belum punya akun?", "New to Seragam Buah Hati?")}{" "}
          <Link
            href="/register"
            className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-ink"
          >
            {tr("Daftar gratis", "Create an account")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
