import Image from "next/image";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/Icons";
import { NAV_FALLBACK_CATEGORIES } from "@/data/catalog";
import { waLink } from "@/lib/site";

// Tautan kategori cepat — pola href sama dengan Header: /kategori/[id].
// Panel ini komponen server (dipakai juga di root not-found.tsx di luar
// provider), jadi memakai fallback statis; database tetap sumber kebenaran
// untuk halaman kategori lainnya.
const QUICK_CATEGORIES = NAV_FALLBACK_CATEGORIES.filter((c) =>
  ["sd", "smp", "sma", "pramuka"].includes(c.id),
);

/**
 * Isi visual inti halaman 404. Dipakai oleh dua pemanggil dengan konteks chrome berbeda:
 * - `app/not-found.tsx` (root): URL tak dikenal — TIDAK ter-bungkus layout toko,
 *   jadi file root menyediakannya nav minimal sendiri.
 * - `app/(shop)/not-found.tsx`: notFound() dari halaman produk/kategori/info —
 *   sudah ter-bungkus (shop)/layout.tsx (Header/Footer hadir), jadi cukup panel ini.
 *
 * Hero memakai grafis SVG "404" (logo-404-buah-hati.svg). Animasi CSS-only (`nf-rise`
 * untuk entrance, `nf-bob` untuk float halus) sehingga aman di kedua konteks.
 */
export default function NotFoundPanel() {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-16 text-center md:py-24">
      <div className="nf-rise mx-auto w-full max-w-xs md:max-w-sm">
        <Image
          src="/images/logo-404-buah-hati.svg"
          alt=""
          width={680}
          height={340}
          unoptimized
          priority
          className="nf-bob h-auto w-full"
        />
      </div>

      <h1
        className="nf-rise mt-8 font-display text-3xl font-black text-ink md:text-4xl"
        style={{ animationDelay: "120ms" }}
      >
        Waduh, halaman nggak ketemu
      </h1>
      <p
        className="nf-rise mx-auto mt-3 max-w-md text-base leading-relaxed text-body"
        style={{ animationDelay: "180ms" }}
      >
        Halaman yang kamu cari sudah dipindahkan, dihapus, atau mungkin memang tidak ada.
        Coba periksa alamat URL-nya, atau pakai jalan pulang di bawah ini.
      </p>

      <div
        className="nf-rise mt-8 flex flex-wrap items-center justify-center gap-3"
        style={{ animationDelay: "240ms" }}
      >
        <Link
          href="/"
          className="hp-btn-primary bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800"
        >
          Kembali ke beranda
        </Link>
        <Link
          href="/kategori/semua"
          className="hp-btn-secondary border border-ink px-8 py-4 text-xs font-bold uppercase text-ink"
        >
          Lihat kategori
        </Link>
        <a
          href={waLink("Halo, saya butuh bantuan menemukan halaman.")}
          target="_blank"
          rel="noopener noreferrer"
          className="hp-btn-secondary flex items-center gap-2 border border-ink px-6 py-4 text-xs font-bold uppercase text-ink"
        >
          <WhatsAppIcon className="h-4 w-4" /> Tanya via WhatsApp
        </a>
      </div>

      <div className="nf-rise mt-12 border-t border-neutral-200 pt-6" style={{ animationDelay: "300ms" }}>
        <p className="text-xs font-bold uppercase text-muted">Atau jelajahi kategori</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {QUICK_CATEGORIES.map((c) => (
            <Link
              key={c.id}
              href={`/kategori/${c.id}`}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase text-body transition-colors duration-200 hover:border-ink hover:bg-brand hover:text-ink"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}