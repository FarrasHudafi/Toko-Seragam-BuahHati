"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePreferences } from "@/context/PreferencesContext";
import type { User } from "@/lib/api";
import { SITE } from "@/lib/site";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/Icons";

const EASE = [0.22, 1, 0.36, 1] as const;

function ModeSwitcher({ mode }: { mode: "login" | "register" }) {
  const searchParams = useSearchParams();
  const { tr } = usePreferences();
  const next = searchParams.get("next");
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div
      role="tablist"
      aria-label={tr("Pilih mode akun", "Choose account mode")}
      className="auth-tab-track grid grid-cols-2 rounded-full border border-neutral-200/80 bg-[#f7f6f2] p-1"
    >
      <Link
        href={`/login${suffix}`}
        role="tab"
        aria-selected={mode === "login"}
        className={`flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-medium transition-all ${
          mode === "login"
            ? "auth-tab-active bg-white text-ink shadow-xs"
            : "text-muted hover:text-ink"
        }`}
      >
        {tr("Masuk", "Sign in")}
      </Link>
      <Link
        href={`/register${suffix}`}
        role="tab"
        aria-selected={mode === "register"}
        className={`flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-medium transition-all ${
          mode === "register"
            ? "auth-tab-active bg-white text-ink shadow-xs"
            : "text-muted hover:text-ink"
        }`}
      >
        {tr("Daftar", "Register")}
      </Link>
    </div>
  );
}

function ModeSwitcherFallback({ mode }: { mode: "login" | "register" }) {
  const { tr } = usePreferences();
  return (
    <div className="auth-tab-track grid grid-cols-2 rounded-full border border-neutral-200/80 bg-[#f7f6f2] p-1">
      <Link
        href="/login"
        className={`flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-medium ${
          mode === "login" ? "auth-tab-active bg-white text-ink shadow-xs" : "text-muted"
        }`}
      >
        {tr("Masuk", "Sign in")}
      </Link>
      <Link
        href="/register"
        className={`flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-medium ${
          mode === "register" ? "auth-tab-active bg-white text-ink shadow-xs" : "text-muted"
        }`}
      >
        {tr("Daftar", "Register")}
      </Link>
    </div>
  );
}

function initialsOf(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

export function SignedInNotice({ user }: { user: User }) {
  const { tr } = usePreferences();
  const targetHref = user.isAdmin ? "/admin" : "/akun";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-2xl border border-neutral-200/90 bg-[#faf9f6] p-4">
        <div
          aria-hidden="true"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-ink"
        >
          {initialsOf(user.name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>

      <div className="space-y-2.5">
        <Link
          href={targetHref}
          className="hp-btn-primary group flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white"
        >
          <span>
            {user.isAdmin
              ? tr("Buka dashboard admin", "Open admin dashboard")
              : tr("Buka halaman akun", "Open my account")}
          </span>
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>

        <Link
          href="/kategori/semua"
          className="flex h-11 w-full items-center justify-center rounded-full border border-neutral-200 text-sm font-medium text-ink transition-colors hover:bg-neutral-50"
        >
          {tr("Lanjut lihat katalog", "Continue browsing catalog")}
        </Link>
      </div>
    </div>
  );
}

export default function AuthShell({
  mode,
  title,
  subtitle,
  showSwitcher = true,
  children,
}: {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  showSwitcher?: boolean;
  children: React.ReactNode;
}) {
  const { tr } = usePreferences();
  const reducedMotion = useReducedMotion();

  const editorialHeadline =
    mode === "login"
      ? tr(
          "Siap masuk sekolah tanpa repot antre.",
          "Ready for the school year, sized to fit.",
        )
      : tr(
          "Satu akun untuk semua pesanan seragam.",
          "One account for every uniform and invoice.",
        );

  return (
    <section className="min-h-[calc(100svh-80px)] bg-[#f7f6f2] px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-[1040px]">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>{tr("Kembali ke beranda", "Back to store")}</span>
          </Link>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="grid overflow-hidden rounded-[28px] border border-neutral-200/90 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.16)] lg:grid-cols-12"
        >
          {/* Editorial photography column — desktop only so mobile form stays immediately above the fold */}
          <div className="hidden p-3 lg:col-span-5 lg:flex">
            <div className="relative flex min-h-[560px] w-full flex-col justify-end overflow-hidden rounded-[20px] bg-[#141414]">
              <Image
                src="/images/Hero Image.png"
                alt={tr(
                  "Siswa mengenakan seragam sekolah Seragam Buah Hati",
                  "Students wearing Seragam Buah Hati school uniforms",
                )}
                fill
                priority
                sizes="(min-width: 1024px) 440px, 100vw"
                className="object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0d0e11]/92 via-[#0d0e11]/35 to-[#0d0e11]/5"
              />

              <div className="relative z-10 space-y-4 p-7">
                <span aria-hidden="true" className="block h-1 w-9 rounded-full bg-brand" />
                <p className="font-display text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-white">
                  {editorialHeadline}
                </p>
                <div className="space-y-1 border-t border-white/15 pt-4 text-xs leading-relaxed text-white/80">
                  <p>
                    {tr(
                      `Gratis ongkir pesanan sekolah min. ${SITE.freeShippingMinQty} pcs`,
                      `Free shipping on school orders of ${SITE.freeShippingMinQty}+ pcs`,
                    )}
                  </p>
                  <p className="text-white/65">{SITE.hours}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Form column — constrained to <= 388px so Google GIS button (400px cap) aligns 100% flush */}
          <div className="flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-11 lg:col-span-7 lg:px-12 lg:py-12">
            <div className="mx-auto w-full max-w-[388px]">
              {showSwitcher && (
                <div className="mb-7">
                  <Suspense fallback={<ModeSwitcherFallback mode={mode} />}>
                    <ModeSwitcher mode={mode} />
                  </Suspense>
                </div>
              )}

              <header className="mb-6 space-y-2">
                <h1 className="font-display text-[30px] font-bold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[34px]">
                  {title}
                </h1>
                <p className="text-sm leading-relaxed text-muted">{subtitle}</p>
              </header>

              {children}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
