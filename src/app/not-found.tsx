import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import NotFoundPanel from "@/components/NotFoundPanel";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan — Seragam Buah Hati",
};

/**
 * 404 root: menangani SEMUA URL yang tidak cocok dengan route mana pun (salah ketik,
 * link lama) dan notFound() di luar segmen (shop). URL tak dikenal tidak ter-bungkus
 * layout route group, jadi file ini menyediakan nav minimalnya sendiri (logo + tautan).
 *
 * JANGAN pakai `data-cc-animate` di sini — ScrollEffects tidak jalan di luar layout
 * (shop) dan kelas itu default opacity:0 (konten jadi invisible). Animasi masuk
 * NotFoundPanel bersifat CSS-only (`nf-rise`).
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-neutral-200 px-4 py-3 md:px-8">
        <Link href="/" className="flex items-center" aria-label={`${SITE.name}, beranda`}>
          {/* Logo lebar (1800x503), sama dengan Header toko */}
          <Image
            src="/images/logo-buah-hati.svg"
            alt=""
            width={1800}
            height={503}
            unoptimized
            className="h-8 w-auto md:h-9"
          />
        </Link>
        <nav aria-label="Navigasi" className="flex items-center gap-4 text-sm md:gap-6">
          <Link href="/" className="text-body transition-colors duration-200 hover:text-ink">
            Beranda
          </Link>
          <Link href="/kategori/semua" className="text-body transition-colors duration-200 hover:text-ink">
            Kategori
          </Link>
          <Link href="/#kontak" className="text-body transition-colors duration-200 hover:text-ink">
            Kontak
          </Link>
        </nav>
      </header>
      <main className="flex flex-1 items-center">
        <NotFoundPanel />
      </main>
    </div>
  );
}