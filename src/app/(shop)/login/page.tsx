"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PageShell from "@/components/PageShell";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { safeRedirectTarget } from "@/lib/safeRedirect";

/** Success note shown when arriving from the register page (?registered=1).
 * useSearchParams must sit inside a Suspense boundary (see the form below). */
function RegisteredBanner() {
  const sp = useSearchParams();
  if (sp.get("registered") !== "1") return null;
  return (
    <div className="bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
      Pendaftaran berhasil! Silakan login dengan akun Anda.
    </div>
  );
}

export default function LoginPage() {
  const { login, user: loggedInUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  if (loggedInUser) {
    return (
      <PageShell title="Login" narrow intro={`Anda sudah login sebagai ${loggedInUser.name}.`}>
        <div className="space-y-4">
          <Link href="/akun" className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800">Buka akun</Link>
        </div>
      </PageShell>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      // Redirect to ?next= if present (same-origin only), else /akun
      const next = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("next") : null;
      window.location.href = safeRedirectTarget(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal login. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell title="Login" narrow intro="Masuk ke akun untuk melihat riwayat pesanan dan download invoice.">
      <form onSubmit={handleSubmit} className="space-y-4 border-t border-neutral-200 pt-6">
        <Suspense fallback={null}>
          <RegisteredBanner />
        </Suspense>
        {error && (
          <div className="bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <label className="block text-xs font-bold text-ink">Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            required
            autoComplete="email"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <label className="block text-xs font-bold text-ink">Password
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
          {loading ? "Memproses..." : "Masuk"}
        </button>

        <p className="text-sm text-muted">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-ink underline underline-offset-4 hover:text-neutral-700">Daftar gratis</Link>
        </p>
      </form>
    </PageShell>
  );
}
