"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageShell from "@/components/PageShell";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { safeRedirectTarget } from "@/lib/safeRedirect";

export default function RegisterPage() {
  const { register, user: loggedInUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (loggedInUser) {
    return (
      <PageShell title="Daftar" narrow intro={`Anda sudah login sebagai ${loggedInUser.name}.`}>
        <div className="space-y-4">
          <Link href="/akun" className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800">Buka akun</Link>
        </div>
      </PageShell>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) return setError("Password minimal 8 karakter.");
    if (password !== confirm) return setError("Konfirmasi password tidak cocok.");

    setLoading(true);
    try {
      await register(name, email, password);
      // No auto-login (anti-enumeration): go to the login page with a success
      // note, carrying ?next= along so the user still lands where they intended.
      const next = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("next") : null;
      const qs = new URLSearchParams({ registered: "1" });
      if (next) qs.set("next", safeRedirectTarget(next));
      router.push(`/login?${qs.toString()}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mendaftar. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell title="Daftar Akun" narrow intro="Buat akun pelanggan untuk memesan seragam dan tracking pembayaran.">
      <form onSubmit={handleSubmit} className="space-y-4 border-t border-neutral-200 pt-6">
        {error && (
          <div className="bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <label className="block text-xs font-bold text-ink">Nama lengkap
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Anda"
            required
            autoComplete="name"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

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
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
          />
        </label>

        <label className="block text-xs font-bold text-ink">Konfirmasi password
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Ulangi password"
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
          {loading ? "Memproses..." : "Daftar"}
        </button>

        <p className="text-sm text-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4 hover:text-neutral-700">Login</Link>
        </p>
      </form>
    </PageShell>
  );
}
