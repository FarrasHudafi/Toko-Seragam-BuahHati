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
      className="min-h-[calc(100vh-80px)] bg-[#f7f6f2] pb-20"
      aria-label="Loading account page"
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="pt-5">
          <div className="h-4 w-32 animate-pulse rounded bg-neutral-200" />
        </div>
        <div className="mt-5 h-44 animate-pulse rounded-3xl bg-neutral-200/80" />
        <div className="mt-6 h-12 w-72 animate-pulse rounded-full bg-white" />
        <div className="mt-7 h-72 animate-pulse rounded-3xl bg-white" />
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
      "Unduh faktur PDF untuk setiap pesanan seragam Anda",
      "Download official PDF invoices for every uniform order",
    ),
    tr(
      "Buka WhatsApp toko dengan rincian barang dan alamat terisi otomatis",
      "Open WhatsApp with your itemized order and address prefilled",
    ),
  ];

  if (!ready || isAdmin) {
    return <AccountLoadingSkeleton />;
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#f7f6f2] pb-20">
        <div className="mx-auto max-w-[1100px] px-4 md:px-8">
          <nav aria-label="Breadcrumb" className="pt-5 text-sm text-neutral-500">
            <Link href="/" className="transition-colors hover:text-ink">
              {tr("Beranda", "Home")}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">{tr("Akun Saya", "My Account")}</span>
          </nav>

          <section className="mt-6 grid overflow-hidden rounded-3xl border border-neutral-200/80 bg-white lg:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <h1 className="font-display text-3xl font-black leading-tight text-ink sm:text-4xl">
                {tr("Masuk ke Akun Pelanggan", "Sign In to Your Account")}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-body">
                {tr(
                  "Kelola pesanan seragam sekolah anak Anda dalam satu tempat — mulai dari cek ongkir hingga unduh faktur resmi.",
                  "Manage all your school uniform orders in one place — from shipping confirmation to PDF invoices.",
                )}
              </p>

              <ul className="mt-6 space-y-3 text-sm text-body">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-ink">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="hp-btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-8 py-3 text-xs font-bold uppercase tracking-wide text-white"
                >
                  {tr("Masuk", "Sign In")}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink bg-white px-8 py-3 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-[#f7f6f2]"
                >
                  {tr("Daftar Akun Baru", "Create Account")}
                </Link>
              </div>
            </div>

            <div className="relative hidden min-h-[340px] bg-[#ebe8e0] lg:block">
              <Image
                src="/images/Hero Image.png"
                alt={tr("Seragam sekolah Seragam Buah Hati", "Seragam Buah Hati school uniforms")}
                fill
                sizes="460px"
                className="object-cover"
              />
            </div>
          </section>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Link
              href="/keranjang"
              className="group flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.10)]"
            >
              <div>
                <p className="text-xs text-muted">{tr("Tas Belanja", "Shopping Bag")}</p>
                <p className="mt-1 font-display text-2xl font-black tabular-nums text-ink">
                  {totalQty} pcs
                </p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f7f6f2] text-ink transition-colors group-hover:bg-brand">
                <BagIcon className="h-5 w-5" />
              </span>
            </Link>

            <Link
              href="/wishlist"
              className="group flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.10)]"
            >
              <div>
                <p className="text-xs text-muted">Wishlist</p>
                <p className="mt-1 font-display text-2xl font-black tabular-nums text-ink">
                  {resolvedWishlistCount} {tr("item", "items")}
                </p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f7f6f2] text-ink transition-colors group-hover:bg-brand">
                <HeartIcon className="h-5 w-5" />
              </span>
            </Link>

            <Link
              href="/informasi/pengiriman"
              className="group flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.10)]"
            >
              <div>
                <p className="text-xs text-muted">{tr("Informasi", "Information")}</p>
                <p className="mt-1 font-display text-2xl font-black text-ink">
                  {tr("Pengiriman", "Shipping")}
                </p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f7f6f2] text-ink transition-colors group-hover:bg-brand">
                <TruckIcon className="h-5 w-5" />
              </span>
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
