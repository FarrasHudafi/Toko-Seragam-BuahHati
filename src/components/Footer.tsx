"use client";

import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { usePreferences } from "@/context/PreferencesContext";

export default function Footer() {
  const { tr } = usePreferences();

  return (
    <footer className="mt-24 rounded-t-[36px] border-t border-neutral-200 bg-soft">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image
            src="/images/logo-buah-hati.svg"
            alt="Seragam Buah Hati"
            width={1800}
            height={503}
            unoptimized
            className="shop-logo-light h-10 w-auto"
          />
          <Image
            src="/images/logo-buah-hati-dark.svg"
            alt="Seragam Buah Hati"
            width={1800}
            height={503}
            unoptimized
            className="shop-logo-dark h-10 w-auto"
          />
          <h3 className="mt-4 font-display text-2xl font-black leading-tight text-ink">
            {SITE.name}
          </h3>
          <p className="mt-4 text-sm text-muted">
            {tr(
              "Toko seragam sekolah terpercaya di Indonesia. Menyediakan seragam berkualitas premium untuk kebutuhan harian dan formal.",
              "Trusted school uniform store in Indonesia. Providing premium quality uniforms for daily wear and formal occasions.",
            )}
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink">
            {tr("Kategori", "Categories")}
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>
              <Link href="/kategori/sd" className="hover:text-ink">
                {tr("SD", "Elementary (SD)")}
              </Link>
            </li>
            <li>
              <Link href="/kategori/smp" className="hover:text-ink">
                {tr("SMP", "Junior High (SMP)")}
              </Link>
            </li>
            <li>
              <Link href="/kategori/sma" className="hover:text-ink">
                {tr("SMA / SMK", "High School (SMA / SMK)")}
              </Link>
            </li>
            <li>
              <Link href="/kategori/pramuka" className="hover:text-ink">
                {tr("Pramuka, Olahraga & Batik", "Scouts, Sports & Batik")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink">
            {tr("Bantuan", "Help")}
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>
              <Link href="/informasi/pembayaran" className="hover:text-ink">
                {tr("Cara Pemesanan", "How to Order")}
              </Link>
            </li>
            <li>
              <Link href="/informasi/pengiriman" className="hover:text-ink">
                {tr("Pengiriman", "Shipping")}
              </Link>
            </li>
            <li>
              <Link href="/informasi/penukaran" className="hover:text-ink">
                {tr("Retur & Pengembalian", "Returns & Exchanges")}
              </Link>
            </li>
            <li>
              <Link href="/informasi/ambil-di-toko" className="hover:text-ink">
                {tr("Ambil di Toko", "In-Store Pickup")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink">
            {tr("Kontak", "Contact")}
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>WhatsApp: {SITE.whatsappDisplay}</li>
            <li>Email: {SITE.email}</li>
            <li>Jakarta, Indonesia</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-neutral-200 py-5 text-center text-xs text-muted">
        <p>
          &copy; {new Date().getFullYear()} {SITE.name}.{" "}
          {tr("Seluruh hak dilindungi.", "All rights reserved.")}
        </p>
        <p className="mt-2">
          <Link href="/informasi/privasi" className="underline underline-offset-4 hover:text-ink">
            {tr("Kebijakan Privasi", "Privacy Policy")}
          </Link>
        </p>
      </div>
    </footer>
  );
}
