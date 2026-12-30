"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageShell from "@/components/PageShell";
import GoogleSignInButton from "@/components/GoogleSignInButton";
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (loggedInUser) {
    return (
      <PageShell
        title={tr("Daftar", "Register")}
        narrow
        intro={tr(
          `Anda sudah login sebagai ${loggedInUser.name}.`,
          `You are already signed in as ${loggedInUser.name}.`,
        )}
      >
        <div className="space-y-4">
          <Link
            href="/akun"
            className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800"
          >
            {tr("Buka akun", "Open account")}
          </Link>
        </div>
      </PageShell>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      return setError(tr("Password minimal 8 karakter.", "Password must be at least 8 characters."));
    }
    if (password !== confirm) {
      return setError(tr("Konfirmasi password tidak cocok.", "Passwords do not match."));
    }

    setLoading(true);
    try {
      await register(name, email, password);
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
    <PageShell
      title={tr("Daftar Akun", "Create Account")}
      narrow
      intro={tr(
        "Buat akun pelanggan untuk memesan seragam dan tracking pembayaran.",
        "Create a customer account to order uniforms and track payment status.",
      )}
    >
      <div className="space-y-4 border-t border-neutral-200 pt-6">
        {error && (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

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

        <form onSubmit={handleSubmit} className="space-y-4">

        <label className="block text-xs font-bold text-ink">
          {tr("Nama lengkap", "Full name")}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tr("Nama Anda", "Your full name")}
            required
            autoComplete="name"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <label className="block text-xs font-bold text-ink">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={tr("nama@email.com", "you@email.com")}
            required
            autoComplete="email"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <label className="block text-xs font-bold text-ink">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tr("Minimal 8 karakter", "At least 8 characters")}
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <label className="block text-xs font-bold text-ink">
          {tr("Konfirmasi password", "Confirm password")}
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={tr("Ulangi password", "Re-enter password")}
            required
            autoComplete="new-password"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="hp-btn-primary flex w-full items-center justify-center gap-2 bg-ink py-4 text-sm font-bold uppercase text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {loading ? tr("Memproses...", "Creating account...") : tr("Daftar", "Register")}
        </button>

        <p className="text-sm text-muted">
          {tr("Sudah punya akun?", "Already have an account?")}{" "}
          <Link
            href="/login"
            className="font-medium text-ink underline underline-offset-4 hover:opacity-75"
          >
            {tr("Login", "Sign in")}
          </Link>
        </p>
        </form>
      </div>
    </PageShell>
  );
}
