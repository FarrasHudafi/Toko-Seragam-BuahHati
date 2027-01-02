"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo } from "react";
import UserDashboard from "@/components/UserDashboard";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { useStore } from "@/context/StoreContext";
import { usePreferences } from "@/context/PreferencesContext";
import { BagIcon, CheckIcon, HeartIcon, TruckIcon } from "@/components/Icons";

function AccountLoadingSkeleton() {
  return (
    <div
      className="min-h-[calc(100vh-80px)] bg-[var(--paper)] pb-20"
      aria-label="Loading account page"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="pt-5">
          <div className="h-3.5 w-32 animate-pulse rounded bg-soft" />
        </div>
        <div className="mt-5 flex items-center justify-between border-b border-neutral-200 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 animate-pulse rounded-xl bg-soft" />
            <div className="space-y-2">
              <div className="h-7 w-48 animate-pulse rounded-md bg-soft" />
              <div className="h-4 w-40 animate-pulse rounded-md bg-soft" />
            </div>
          </div>
          <div className="h-10 w-36 animate-pulse rounded-lg bg-soft" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[232px_1fr] lg:gap-12">
          <div className="hidden space-y-2 lg:block">
            <div className="h-11 animate-pulse rounded-lg bg-soft" />
            <div className="h-11 animate-pulse rounded-lg bg-soft" />
            <div className="h-11 animate-pulse rounded-lg bg-soft" />
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-neutral-200 bg-soft" />
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  const { user, ready } = useAuth();
  const { ready: catalogReady, productBySlug } = useCatalog();
  const { totalQty, wishlist } = useStore();
  const { tr } = usePreferences();
  const router = useRouter();
  const isAdmin = !!user?.isAdmin;

  useEffect(() => {
    if (isAdmin) router.replace("/admin");
  }, [isAdmin, router]);

  const resolvedWishlistCount = useMemo(() => {
    if (!catalogReady) return wishlist.length;
    return wishlist.filter((slug) => productBySlug.has(slug)).length;
  }, [catalogReady, productBySlug, wishlist]);

  const benefits = [
    tr(
      "Pantau status konfirmasi stok dan ongkos kirim dari admin toko",
      "Track stock and shipping fee confirmation from our store admin",
    ),
    tr(
      "Simpan alamat pengiriman agar checkout berikutnya tinggal 1 klik",
      "Save shipping addresses for one-click repeat checkout",
    ),
    tr(
      "Unduh faktur PDF resmi untuk setiap pesanan seragam Anda",
      "Download official PDF invoices for every uniform order",
    ),
  ];

  if (!ready || isAdmin) {
    return <AccountLoadingSkeleton />;
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[var(--paper)] pb-20">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <nav aria-label="Breadcrumb" className="pt-5 text-xs uppercase text-muted">
            <Link href="/" className="transition-colors hover:text-ink">
              {tr("Beranda", "Home")}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">{tr("Akun Saya", "My Account")}</span>
          </nav>

          <section className="mt-6 grid overflow-hidden rounded-xl border border-neutral-200 bg-white lg:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <h1 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                {tr("Masuk ke Akun Pelanggan", "Sign In to Your Account")}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-body">
                {tr(
                  "Kelola pesanan seragam sekolah, buku alamat, dan faktur resmi Anda dalam satu tempat.",
                  "Manage school uniform orders, saved addresses, and official invoices in one place.",
                )}
              </p>

              <ul className="mt-6 space-y-3 text-sm text-body">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-brand text-ink">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="hp-btn-primary inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-8 py-3 text-xs font-bold uppercase tracking-wide text-white"
                >
                  {tr("Masuk", "Sign In")}
                </Link>
                <Link
                  href="/register"
                  className="hp-btn-secondary inline-flex min-h-11 items-center justify-center rounded-lg border border-ink bg-white px-8 py-3 text-xs font-bold uppercase tracking-wide text-ink"
                >
                  {tr("Daftar akun baru", "Create account")}
                </Link>
              </div>
            </div>

            <div className="relative hidden min-h-[340px] border-l border-neutral-200 bg-soft lg:block">
              <Image
                src="/images/Hero Image.png"
                alt={tr("Seragam sekolah Seragam Buah Hati", "Seragam Buah Hati school uniforms")}
                fill
                sizes="460px"
                className="object-cover"
              />
            </div>
          </section>

          <div className="mt-6 grid grid-cols-1 divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Link
              href="/keranjang"
              className="group flex items-center justify-between p-5 transition-colors hover:bg-soft"
            >
              <div>
                <p className="text-xs text-muted">{tr("Keranjang", "Cart")}</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">{totalQty} pcs</p>
              </div>
              <BagIcon className="h-5 w-5 text-ink" />
            </Link>

            <Link
              href="/wishlist"
              className="group flex items-center justify-between p-5 transition-colors hover:bg-soft"
            >
              <div>
                <p className="text-xs text-muted">Wishlist</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {resolvedWishlistCount} {tr("item", "items")}
                </p>
              </div>
              <HeartIcon className="h-5 w-5 text-ink" />
            </Link>

            <Link
              href="/informasi/pengiriman"
              className="group flex items-center justify-between p-5 transition-colors hover:bg-soft"
            >
              <div>
                <p className="text-xs text-muted">{tr("Informasi", "Information")}</p>
                <p className="mt-1 text-xl font-bold text-ink">{tr("Pengiriman", "Shipping")}</p>
              </div>
              <TruckIcon className="h-5 w-5 text-ink" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<AccountLoadingSkeleton />}>
      <UserDashboard />
    </Suspense>
  );
}
