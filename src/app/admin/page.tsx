"use client";

import Link from "next/link";
import PageShell from "@/components/PageShell";
import AdminDashboard from "@/components/AdminDashboard";
import { useAuth } from "@/context/AuthContext";

export default function AdminPage() {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <PageShell title="Admin Panel" crumb="Admin Panel" narrow>
        <p className="py-12 text-sm text-muted">Memeriksa sesi admin...</p>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell
        title="Admin Panel"
        crumb="Admin Panel"
        narrow
        intro="Masuk dengan akun admin untuk mengelola pesanan masuk, ongkir, dan status pembayaran."
      >
        <div className="space-y-4">
          <div className="border border-neutral-200 bg-soft p-5 text-sm text-ink">
            Anda belum login. Silakan masuk terlebih dahulu.
          </div>
          <Link
            href="/login?next=/admin"
            className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white"
          >
            Login Admin
          </Link>
        </div>
      </PageShell>
    );
  }

  if (!user.isAdmin) {
    return (
      <PageShell
        title="Akses Ditolak"
        crumb="Admin Panel"
        narrow
        intro="Halaman ini hanya tersedia untuk akun dengan peran Admin."
      >
        <div className="space-y-4">
          <div className="border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
            Anda masuk sebagai <span className="font-bold">{user.email}</span> (Pelanggan).
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/akun"
              className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white"
            >
              Ke Halaman Akun
            </Link>
            <Link
              href="/"
              className="inline-block border border-neutral-300 bg-white px-8 py-4 text-xs font-bold uppercase text-ink hover:bg-soft"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return <AdminDashboard />;
}
