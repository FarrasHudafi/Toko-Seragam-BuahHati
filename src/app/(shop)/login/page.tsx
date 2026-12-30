"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PageShell from "@/components/PageShell";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { ApiError, type User } from "@/lib/api";
import { safeRedirectTarget } from "@/lib/safeRedirect";

function RegisteredBanner() {
  const sp = useSearchParams();
  const { tr } = usePreferences();
  if (sp.get("registered") !== "1") return null;
  return (
    <div className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
      {tr(
        "Pendaftaran berhasil! Silakan login dengan akun Anda.",
        "Registration successful! Please sign in with your account.",
      )}
    </div>
  );
}

export default function LoginPage() {
  const { login, user: loggedInUser } = useAuth();
  const { tr } = usePreferences();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (loggedInUser) {
    return (
      <PageShell
        title={tr("Login", "Sign In")}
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const signedIn = await login(email, password);
      redirectAfterLogin(signedIn);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal login. Silakan coba lagi.", "Failed to sign in. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      title={tr("Login", "Sign In")}
      narrow
      intro={tr(
        "Masuk ke akun untuk melihat riwayat pesanan dan download invoice.",
        "Sign in to view your order history and download invoices.",
      )}
    >
      <div className="space-y-4 border-t border-neutral-200 pt-6">
        <Suspense fallback={null}>
          <RegisteredBanner />
        </Suspense>
        {error && (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <GoogleSignInButton
          mode="signin"
          onSuccess={(u) => redirectAfterLogin(u)}
          onError={(msg) => setError(msg)}
        />

        <form onSubmit={handleSubmit} className="space-y-4">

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
            placeholder="••••••••"
            required
            autoComplete="current-password"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="hp-btn-primary flex w-full items-center justify-center gap-2 bg-ink py-4 text-sm font-bold uppercase text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {loading ? tr("Memproses...", "Signing in...") : tr("Masuk", "Sign In")}
        </button>

        <p className="text-sm text-muted">
          {tr("Belum punya akun?", "Don't have an account?")}{" "}
          <Link
            href="/register"
            className="font-medium text-ink underline underline-offset-4 hover:opacity-75"
          >
            {tr("Daftar gratis", "Create one for free")}
          </Link>
        </p>
        </form>
      </div>
    </PageShell>
  );
}
