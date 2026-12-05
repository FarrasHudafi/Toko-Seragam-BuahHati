"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import PageShell from "@/components/PageShell";
import UserDashboard from "@/components/UserDashboard";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";

export default function AccountPage() {
  const { user, ready } = useAuth();
  const { totalQty, wishlist } = useStore();
  const router = useRouter();
  const isAdmin = !!user?.isAdmin;

  // Admins manage orders in the dedicated /admin dashboard.
  useEffect(() => {
    if (isAdmin) router.replace("/admin");
  }, [isAdmin, router]);

  if (isAdmin) {
    return (
      <PageShell title="Akun" narrow>
        <p className="py-8 text-sm text-muted">Mengalihkan ke dashboard admin...</p>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell
        title="Akun"
        narrow
        intro="Masuk untuk melihat status pesanan, catatan toko, dan mengunduh faktur PDF."
      >
        <div className="space-y-6">
          {!ready ? (
            <p className="py-8 text-sm text-muted">Memuat...</p>
          ) : (
            <div className="border border-ink bg-white">
              <div className="bg-ink px-6 py-4 text-white">
                <span className="inline-block bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-ink">
                  Akun Pelanggan
                </span>
                <h2 className="mt-2 font-display text-2xl font-black text-white">
                  Masuk atau Daftar Akun
                </h2>
              </div>
              <div className="space-y-4 p-6">
                <p className="text-sm leading-relaxed text-body">
                  Dengan akun pelanggan, Anda bisa melacak status pesanan seragam dari konfirmasi stok hingga pelunasan dan mengunduh faktur resmi.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/login"
                    className="hp-btn-primary inline-block bg-ink px-8 py-3.5 text-xs font-bold uppercase tracking-wide text-white"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="inline-block border border-ink bg-white px-8 py-3.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft"
                  >
                    Daftar Akun
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link
              href="/keranjang"
              className="border border-neutral-200 bg-soft p-4 transition-colors hover:border-ink"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Tas Belanja</p>
              <p className="mt-1 font-display text-xl font-black text-ink">{totalQty} pcs</p>
            </Link>
            <Link
              href="/wishlist"
              className="border border-neutral-200 bg-soft p-4 transition-colors hover:border-ink"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Wishlist</p>
              <p className="mt-1 font-display text-xl font-black text-ink">{wishlist.length} item</p>
            </Link>
            <Link
              href="/informasi/pengiriman"
              className="border border-neutral-200 bg-soft p-4 transition-colors hover:border-ink"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Informasi</p>
              <p className="mt-1 font-display text-xl font-black text-ink">Pengiriman</p>
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return <UserDashboard />;
}
