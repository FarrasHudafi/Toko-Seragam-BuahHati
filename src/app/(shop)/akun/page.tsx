"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import PageShell from "@/components/PageShell";
import UserDashboard from "@/components/UserDashboard";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { BagIcon, HeartIcon, TruckIcon } from "@/components/Icons";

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
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
              <div className="bg-ink px-6 py-5 text-white">
                <span className="inline-block rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-ink">
                  Akun Pelanggan
                </span>
                <h2 className="mt-2.5 font-display text-2xl font-black text-white">
                  Masuk atau Daftar Akun
                </h2>
              </div>
              <div className="space-y-5 p-6">
                <p className="text-sm leading-relaxed text-body">
                  Dengan akun pelanggan, Anda bisa melacak status pesanan seragam dari konfirmasi stok hingga pelunasan dan mengunduh faktur resmi.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/login"
                    className="hp-btn-primary inline-block rounded-full px-8 py-3 text-sm font-semibold text-white"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="inline-block rounded-full border border-ink bg-white px-8 py-3 text-sm font-semibold text-ink transition-colors hover:bg-soft"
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
              className="group rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-soft text-body transition-colors group-hover:bg-brand group-hover:text-ink">
                <BagIcon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-xs font-medium text-muted">Tas Belanja</p>
              <p className="mt-0.5 font-display text-xl font-black text-ink">{totalQty} pcs</p>
            </Link>
            <Link
              href="/wishlist"
              className="group rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-soft text-body transition-colors group-hover:bg-brand group-hover:text-ink">
                <HeartIcon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-xs font-medium text-muted">Wishlist</p>
              <p className="mt-0.5 font-display text-xl font-black text-ink">{wishlist.length} item</p>
            </Link>
            <Link
              href="/informasi/pengiriman"
              className="group rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-soft text-body transition-colors group-hover:bg-brand group-hover:text-ink">
                <TruckIcon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-xs font-medium text-muted">Informasi</p>
              <p className="mt-0.5 font-display text-xl font-black text-ink">Pengiriman</p>
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return <UserDashboard />;
}
