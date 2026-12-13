"use client";

import Link from "next/link";
import { ChevronRight } from "@/components/Icons";
import UniformSetArt, { type UniformJenjang } from "@/components/UniformSetArt";
import { useCatalog } from "@/context/CatalogContext";

interface JenjangCard {
  id: UniformJenjang;
  badge: string;
  badgeBg: string;
  title: string;
}

/**
 * Halaman direktori /kategori/semua: pilihan 4 jenjang utama sekolah.
 * Jumlah produk per kategori diambil dari katalog (database) lewat context.
 */
const MAIN_JENJANG: JenjangCard[] = [
  {
    id: "sd",
    badge: "SD / MI",
    badgeBg: "#b91c1c",
    title: "SERAGAM SD / MI",
  },
  {
    id: "smp",
    badge: "SMP / MTs",
    badgeBg: "#1e3a8a",
    title: "SERAGAM SMP / MTS",
  },
  {
    id: "sma",
    badge: "SMA / SMK",
    badgeBg: "#4b5563",
    title: "SERAGAM SMA / SMK",
  },
  {
    id: "pramuka",
    badge: "PRAMUKA+",
    badgeBg: "#78350f",
    title: "PRAMUKA, OLAHRAGA & BATIK",
  },
];

export default function AllCategoriesDirectory() {
  const { products } = useCatalog();
  const countFor = (id: UniformJenjang) => products.filter((p) => p.categoryId === id).length;

  return (
    <div data-cc-animate="" className="mx-auto max-w-[1280px] px-4 pb-16 md:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pt-5 text-xs text-muted sm:text-sm">
        <Link href="/" className="transition-colors hover:text-ink">
          Beranda
        </Link>
        <span className="mx-1.5 text-neutral-400">/</span>
        <span className="font-medium text-ink">Kategori Seragam</span>
      </nav>

      {/* Header */}
      <header className="pb-8 pt-6 md:pb-10">
        <h1 className="font-display text-3xl font-black leading-tight tracking-tight text-ink sm:text-4xl md:text-[2.65rem]">
          Kategori Seragam Sekolah
        </h1>
        <p className="mt-2 text-xs text-muted sm:text-sm">
          Silakan pilih jenjang sekolah
        </p>
      </header>

      {/* Grid 4 kartu kategori */}
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {MAIN_JENJANG.map((c) => (
          <li key={c.id}>
            <Link
              href={`/kategori/${c.id}`}
              aria-label={`${c.title} — Lihat Produk`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_18px_36px_-22px_rgba(0,0,0,0.22)]"
            >
              {/* Area ilustrasi seragam */}
              <div className="relative aspect-[4/4.3] w-full bg-[#f3f4f6] px-3 pb-3 pt-10">
                {/* Baris lencana atas */}
                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                  <span
                    className="rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-2xs"
                    style={{ backgroundColor: c.badgeBg }}
                  >
                    {c.badge}
                  </span>
                  <span className="rounded-md border border-neutral-200/90 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs">
                    {countFor(c.id)} Produk
                  </span>
                </div>

                {/* Ilustrasi seragam */}
                <div className="flex h-full w-full items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]">
                  <UniformSetArt jenjang={c.id} className="max-h-full max-w-full" />
                </div>
              </div>

              {/* Footer kartu */}
              <div className="flex flex-1 flex-col items-center justify-center bg-white px-4 py-6 text-center">
                <h2
                  className="text-[15px] font-extrabold uppercase tracking-wide text-ink sm:text-[17px]"
                  style={{ fontFamily: "var(--font-sans)", letterSpacing: "0.01em" }}
                >
                  {c.title}
                </h2>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-neutral-600 transition-colors group-hover:text-ink">
                  Lihat Produk
                  <ChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
