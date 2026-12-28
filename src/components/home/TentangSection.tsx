"use client";

import Link from "next/link";
import { WhatsAppIcon } from "@/components/Icons";
import { ScrollCard } from "@/components/motion/ScrollCard";
import { ScrollHeading } from "@/components/motion/ScrollHeading";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { WordScrub } from "@/components/motion/WordScrub";
import { SITE, waLink } from "@/lib/site";
import { usePreferences } from "@/context/PreferencesContext";

const STEPS = [
  {
    n: "01",
    t: { id: "Pilih produk", en: "Pick products" },
    d: {
      id: "Tentukan warna dan ukuran, masukkan ke tas.",
      en: "Select color and size, then add to your shopping bag.",
    },
  },
  {
    n: "02",
    t: { id: "Kirim lewat WhatsApp", en: "Send via WhatsApp" },
    d: {
      id: "Isi data pengiriman, pesanan terkirim sebagai chat.",
      en: "Enter shipping details and send your itemized order in chat.",
    },
  },
  {
    n: "03",
    t: { id: "Konfirmasi dan bayar", en: "Confirm & pay" },
    d: {
      id: "Admin mengonfirmasi stok, ongkir dan rekening.",
      en: "Our admin confirms stock, shipping fee, and payment account.",
    },
  },
  {
    n: "04",
    t: { id: "Pesanan dikirim", en: "Order shipped" },
    d: {
      id: "Atau ambil sendiri di toko tanpa ongkir.",
      en: "Delivered to your door or free pickup directly at our store.",
    },
  },
];

export default function TentangSection() {
  const { lang, tr } = usePreferences();

  return (
    <section
      id="tentang"
      aria-label={tr("Tentang kami", "About us")}
      className="mx-auto max-w-[1440px] scroll-mt-24 px-4 md:px-8 xl:px-16"
    >
      <div className="mx-auto max-w-2xl text-center">
        <ScrollHeading
          prefix={tr("Tentang", "About")}
          serifWord={tr("Kami", "Us")}
          className="font-display text-3xl font-black md:text-4xl"
        />
        <p className="mt-3 text-sm leading-relaxed text-body">
          {tr(
            "Seragam yang nyaman, awet dan rapi, supaya anak fokus belajar, bukan membetulkan baju.",
            "Comfortable, durable, and crisp uniforms so students stay focused on learning.",
          )}
        </p>
      </div>

      {/* Cerita kami */}
      <div className="mt-14 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <h3 className="font-display text-2xl font-black">{tr("Cerita kami", "Our story")}</h3>
        <div className="space-y-4">
          <WordScrub
            key={`tentang-scrub-${lang}`}
            text={tr(
              `${SITE.name} berawal dari kebutuhan orang tua akan seragam yang tidak cepat rusak setelah beberapa kali cuci. Kami memilih bahan yang menyerap keringat, memeriksa setiap jahitan, dan menyediakan ukuran dari anak SD sampai SMA.`,
              `${SITE.name} started from parents looking for school uniforms that hold up after repeated washes. We select breathable fabrics, inspect every seam, and stock full sizing from elementary to high school.`,
            )}
            className="text-sm leading-relaxed text-body md:text-base"
          />
          <p className="text-sm leading-relaxed text-body md:text-base">
            {tr(
              "Kami melayani satuan untuk keluarga dan partai untuk sekolah, termasuk bordir nama dan logo. Pemesanan dan pembayaran lewat WhatsApp supaya Anda bisa bertanya langsung soal ukuran dan stok.",
              "We serve individual family orders as well as bulk school orders, including custom name and crest embroidery. Ordering via WhatsApp makes it easy to ask about sizing and stock directly.",
            )}
          </p>
        </div>
      </div>

      {/* Cara pesan */}
      <div className="mt-14">
        <h3 className="font-display text-2xl font-black">{tr("Cara pesan", "How to order")}</h3>
        <ol className="mt-6 grid gap-8 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <ScrollCard key={s.n} as="li" index={i}>
              <span className="font-display text-4xl font-black text-ink">{s.n}</span>
              <h4 className="mt-2 font-display text-xl font-extrabold text-ink">{s.t[lang]}</h4>
              <p className="mt-1 text-sm leading-relaxed text-body">{s.d[lang]}</p>
            </ScrollCard>
          ))}
        </ol>
      </div>

      {/* Kunjungi toko */}
      <ScrollReveal className="mt-14 rounded-2xl border border-neutral-200 p-8">
        <h3 className="font-display text-2xl font-black">{tr("Kunjungi toko", "Visit our store")}</h3>
        <dl className="mt-6 grid gap-6 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-bold text-ink">{tr("Alamat", "Address")}</dt>
            <dd className="mt-1 leading-relaxed text-body">{SITE.address}</dd>
          </div>
          <div>
            <dt className="font-bold text-ink">{tr("Jam buka", "Opening hours")}</dt>
            <dd className="mt-1 leading-relaxed text-body">
              {tr(SITE.hours, "Monday to Saturday, 08:00 - 17:00 WIB")}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-ink">WhatsApp</dt>
            <dd className="mt-1 leading-relaxed text-body">{SITE.whatsappDisplay}</dd>
          </div>
        </dl>
        <Link href="/informasi/ambil-di-toko" className="mt-6 inline-block text-sm text-ink underline underline-offset-4">
          {tr("Cara ambil di toko", "In-store pickup guide")}
        </Link>
      </ScrollReveal>

      {/* CTA */}
      <ScrollReveal
        delay={0.06}
        className="mt-14 flex flex-col items-start justify-between gap-5 rounded-2xl bg-brand-soft p-8 md:flex-row md:items-center"
      >
        <h3 className="font-display text-2xl font-black md:text-3xl">
          {tr("Seragam untuk sekolah Anda?", "Uniforms for your school?")}
        </h3>
        <a
          href={waLink(
            tr(
              "Halo, kami tertarik memesan seragam untuk sekolah.",
              "Hello, we are interested in ordering uniforms for our school.",
            ),
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="hp-btn-primary flex items-center gap-2 rounded-full bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800"
        >
          <WhatsAppIcon className="h-5 w-5" /> {tr("Hubungi admin", "Contact admin")}
        </a>
      </ScrollReveal>
    </section>
  );
}