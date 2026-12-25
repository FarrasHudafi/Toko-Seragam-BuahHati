"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import GarmentArt from "@/components/GarmentArt";
import { HeroMedia } from "@/components/motion/HeroMedia";
import { HeroTitle } from "@/components/motion/HeroTitle";
import { HoverTiltMedia } from "@/components/motion/HoverTiltMedia";
import { MaskText } from "@/components/motion/MaskText";
import { ParallaxToken } from "@/components/motion/ParallaxToken";
import { ScrollCard } from "@/components/motion/ScrollCard";
import { ScrollHeading } from "@/components/motion/ScrollHeading";
import { WordScrub } from "@/components/motion/WordScrub";
import {
  NAV_FALLBACK_CATEGORIES,
  type CategoryId,
} from "@/data/catalog";
import { formatRupiah } from "@/lib/site";
import { useCatalog } from "@/context/CatalogContext";

const smoothEase = [0.22, 1, 0.36, 1] as const;

const CATEGORY_IMAGES: Partial<Record<CategoryId, string>> = {
  sd: "/images/Frame.png",
  smp: "/images/Frame2.png",
  sma: "/images/Frame3.png",
  pramuka: "/images/Frame4.png",
};

const CATEGORY_LABELS: Partial<Record<CategoryId, string>> = {
  sd: "SD (Merah Putih)",
  smp: "SMP (Putih Biru)",
  sma: "SMA / SMK (Putih Abu-abu)",
  pramuka: "Pramuka, Olahraga & Batik",
};

const FEATURED = [
  {
    slug: "kemeja-sd-putih-lengan-pendek",
    name: "Seragam SD Putih",
    image: "/images/Frame produk unggulan sd-original.png",
  },
  {
    slug: "celana-panjang-biru-smp",
    name: "Seragam SMP Biru",
    image: "/images/Frame produk unggulan smp.png",
  },
  {
    slug: "celana-panjang-abu-sma",
    name: "Seragam SMA Abu",
    image: "/images/Frame produk unggulan sma.png",
  },
  {
    slug: "setelan-pramuka-siaga",
    name: "Setelan Pramuka",
    image: "/images/Frame produk unggulan pramuka.png",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Seragam anak rapi sampai akhir tahun ajaran. Jahitan tidak menganga walau dicuci mingguan.",
    name: "Bu Rina",
    role: "Orang tua siswa SD",
  },
  {
    quote:
      "Pesan 120 pcs untuk sekolah, ukuran seragamnya konsisten. Gratis ongkir sesuai janji.",
    name: "Pak Dedi",
    role: "Wakil Kepala Sekolah",
  },
  {
    quote:
      "Tabel ukuran lengkap jadi tidak salah pilih. Blus anak saya pas sekali dipakai.",
    name: "Sari",
    role: "Orang tua siswa SMP",
  },
];

export default function Home() {
  const { categories, products, productBySlug } = useCatalog();
  const countFor = (id: CategoryId) =>
    products.filter((p) => p.categoryId === id).length;
  const reduced = useReducedMotion();
  const homeCats = categories.length > 0 ? categories : NAV_FALLBACK_CATEGORIES;

  return (
    <>
      <section className="overflow-x-clip bg-white" aria-label="Pengantar toko">
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-14 md:grid-cols-[5fr_7fr] md:px-8 xl:px-16">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <HeroTitle
              lines={[
                "Seragam rapi,",
                { text: "nyaman dipakai", serif: true },
                "seharian.",
              ]}
              className="text-4xl font-black leading-[1.02] text-ink md:text-6xl"
            />
            <motion.div
              className="mt-6"
              initial={reduced ? false : { opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.85, ease: smoothEase }}
            >
              <MaskText
                as="p"
                text="Kualitas premium dengan bahan katun lembut dan jahitan tahan lama. Cocok untuk kebutuhan sekolah harian dan acara formal."
                className="max-w-md text-xs text-body md:text-sm"
              />
              <div className="mt-10 flex flex-wrap justify-center gap-4 md:justify-start">
                <Link
                  href="/kategori/semua"
                  className="group inline-flex items-center gap-3 rounded-full border border-ink px-7 py-3 text-sm font-bold uppercase tracking-wide text-ink transition-colors duration-300 hover:bg-ink hover:text-white"
                >
                  <span>Lihat Koleksi</span>
                  <span
                    aria-hidden="true"
                    className="grid h-7 w-7 place-items-center rounded-full bg-brand text-ink transition-transform duration-300 ease-out group-hover:rotate-45"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 12L12 4M12 4H5M12 4V11" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </Link>
              </div>
            </motion.div>
          </div>
          <div className="group/hero relative mx-auto w-full max-w-[560px] md:ml-auto md:mr-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 -z-0 rounded-3xl bg-brand/25 opacity-0 blur-3xl transition-all duration-700 ease-out group-hover/hero:scale-105 group-hover/hero:opacity-100"
            />
            <ParallaxToken
              depth={-0.75}
              initialRotate={-10}
              enterDelay={0.45}
              className="pointer-events-none absolute -top-3 -left-3 z-20 hidden md:block"
            >
              <div className="token bg-brand text-ink transition-transform duration-500 ease-out group-hover/hero:scale-110 group-hover/hero:-rotate-6">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3l2.4 5.8L20 11l-5.6 2.2L12 19l-2.4-5.8L4 11l5.6-2.2L12 3z" strokeLinejoin="round" />
                </svg>
              </div>
            </ParallaxToken>
            <ParallaxToken
              depth={0.65}
              initialRotate={12}
              enterDelay={0.55}
              className="pointer-events-none absolute -right-3 bottom-4 z-20 hidden md:block"
            >
              <div className="token border border-neutral-200 bg-white text-ink transition-transform duration-500 ease-out group-hover/hero:scale-110 group-hover/hero:rotate-6">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 3l6 4v5c0 4.2-2.6 7.5-6 9-3.4-1.5-6-4.8-6-9V7l6-4z" strokeLinejoin="round" />
                  <path d="M9.5 12l1.8 1.8L15 10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </ParallaxToken>
            <HeroMedia className="relative z-10">
              <HoverTiltMedia
                maxTilt={4.5}
                hoverScale={1.035}
                parallaxOffset={10}
                className="aspect-[4/5] w-full rounded-2xl"
              >
                <Image
                  src="/images/Hero Image.png"
                  alt="Siswa mengenakan seragam sekolah"
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 560px"
                  className="object-cover"
                />
              </HoverTiltMedia>
            </HeroMedia>
          </div>
        </div>
      </section>

      <section
        className="rounded-t-[36px] bg-soft/60 py-14"
        aria-label="Belanja per kategori"
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16">
          <div className="mx-auto max-w-2xl text-center">
            <ScrollHeading
              prefix="Belanja Berdasarkan"
              serifWord="Kategori"
              className="font-display text-3xl font-black md:text-4xl"
            />
            <MaskText
              as="p"
              text="Pilih kategori yang sesuai dengan kebutuhan sekolah atau organisasi Anda"
              className="mt-3 text-sm text-body"
            />
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {homeCats.filter((c) => c.id !== "atribut").map((c, i) => (
              <ScrollCard key={c.id} index={i}>
                <Link
                  href={`/kategori/${c.id}`}
                  className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_18px_38px_-12px_rgba(0,0,0,0.12)]"
                >
                  <HoverTiltMedia
                    maxTilt={7}
                    hoverScale={1.08}
                    parallaxOffset={7}
                    className="aspect-[4/3] bg-soft"
                    overlay={
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 origin-left scale-x-0 bg-brand transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                      />
                    }
                  >
                    {CATEGORY_IMAGES[c.id] ? (
                      <Image
                        src={CATEGORY_IMAGES[c.id]!}
                        alt={c.name}
                        fill
                        sizes="20vw"
                        className="object-contain"
                      />
                    ) : (
                      <GarmentArt
                        type={c.art}
                        color={c.id === "atribut" ? "#c1121f" : c.color}
                        accent={c.color}
                      />
                    )}
                  </HoverTiltMedia>
                  <span className="flex flex-col gap-1 p-4">
                    <span className="font-display text-lg font-extrabold text-ink underline-offset-4 group-hover:underline">
                      {CATEGORY_LABELS[c.id] ?? c.label}
                    </span>
                    <span className="text-xs text-muted">
                      {countFor(c.id)} item
                    </span>
                  </span>
                </Link>
              </ScrollCard>
            ))}
          </ul>
        </div>
      </section>

      <div className="space-y-24 pt-16">
        <section
          className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16"
          aria-label="Produk unggulan"
        >
          <div className="mx-auto max-w-2xl text-center">
            <ScrollHeading
              prefix="Produk"
              serifWord="Unggulan"
              className="font-display text-3xl font-black md:text-4xl"
            />
            <MaskText
              as="p"
              text="Pilihan terbaik dari kami untuk kebutuhan sekolah harian"
              className="mt-3 text-sm text-body"
            />
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED.map((f, i) => {
              const prod = productBySlug.get(f.slug);
              if (!prod) return null;
              const sizeRange = `${prod.sizes[0]} - ${prod.sizes[prod.sizes.length - 1]}`;
              return (
                <ScrollCard key={f.slug} index={i}>
                  <Link href={`/produk/${f.slug}`} className="group block">
                    <HoverTiltMedia
                      maxTilt={8}
                      hoverScale={1.085}
                      parallaxOffset={10}
                      className="aspect-square rounded-2xl bg-soft ring-1 ring-inset ring-black/5"
                      overlay={
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-3 right-3 z-20 grid h-9 w-9 scale-75 place-items-center rounded-full bg-brand text-ink opacity-0 shadow-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:rotate-45 group-hover:opacity-100"
                          >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M4 12L12 4M12 4H5M12 4V11" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex translate-y-3 items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-ink opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100"
                          >
                            Lihat Detail
                          </span>
                        </>
                      }
                    >
                      <Image
                        src={f.image}
                        alt={f.name}
                        fill
                        sizes="25vw"
                        className="object-cover"
                      />
                    </HoverTiltMedia>
                    <span className="mt-3 block font-display text-lg font-extrabold text-ink underline-offset-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:underline">
                      {f.name}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      Ukuran: {sizeRange}
                    </span>
                    <span className="mt-1 block text-ink">
                      {formatRupiah(prod.price)}
                    </span>
                  </Link>
                </ScrollCard>
              );
            })}
          </ul>
        </section>

        <section
          className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16"
          aria-label="Kenapa beli di sini"
        >
          <ScrollHeading
            prefix="Kenapa Beli"
            serifWord="di Sini?"
            className="text-center font-display text-3xl font-extrabold md:text-4xl"
          />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Bahan Awet Jahitan Kuat",
                body: (
                  <>
                    Katun Oxford TC, drill dan rapih drill dipilih supaya adem,
                    tidak mudah melar dan tahan dicuci berulang kali.
                  </>
                ),
              },
              {
                title: "Ukuran yang Pas",
                body: (
                  <>
                    Tabel ukuran lengkap di setiap produk, plus{" "}
                    <Link
                      href="/panduan-ukuran"
                      className="underline underline-offset-4"
                    >
                      panduan cara mengukur
                    </Link>{" "}
                    yang mudah diikuti.
                  </>
                ),
              },
              {
                title: "Pesan Mudah, Dikirim Cepat",
                body: (
                  <>
                    Cukup pilih ukuran & jumlah, lalu pesan via WhatsApp.
                    Pengiriman 2–5 hari kerja ke seluruh Indonesia.
                  </>
                ),
              },
            ].map((item, i) => (
              <ScrollCard key={item.title} index={i}>
                <div className="flex h-full flex-col items-center gap-3 rounded-2xl border border-neutral-200 bg-soft p-8 text-center transition-transform duration-300 hover:-translate-y-1">
                  <span className="font-display text-xl font-black">
                    {item.title}
                  </span>
                  <p className="max-w-xs text-sm">{item.body}</p>
                </div>
              </ScrollCard>
            ))}
          </ul>
        </section>

        <section
          className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16"
          aria-label="Ukuran"
        >
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <ScrollHeading
                prefix="Ukuran"
                serifWord="yang Pas"
                as="h3"
                align="left"
                className="font-display text-2xl font-black md:text-3xl"
              />
              <WordScrub
                text="Kami menyediakan panduan ukuran untuk memastikan seragam Anda nyaman dipakai. Cek panduan lengkap kami untuk memilih ukuran yang tepat."
                className="mt-4 text-sm leading-relaxed text-body md:text-base"
              />
              <Link
                href="/panduan-ukuran"
                className="mt-5 inline-block text-sm font-bold text-ink underline underline-offset-4"
              >
                Lihat panduan lengkap &rarr;
              </Link>
            </div>
            <ScrollCard
              as="div"
              index={1}
              className="flex w-full flex-col justify-center overflow-hidden rounded-2xl border border-neutral-200"
            >
              <table className="w-full text-center text-sm">
                <thead className="bg-soft">
                  <tr>
                    <th className="px-4 py-3 font-bold text-ink">Ukuran</th>
                    <th className="px-4 py-3 font-bold text-ink">24</th>
                    <th className="px-4 py-3 font-bold text-ink">26</th>
                    <th className="px-4 py-3 font-bold text-ink">28</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-neutral-200">
                    <td className="px-4 py-3 font-bold text-ink">Lebar Dada</td>
                    <td className="px-4 py-3 text-muted">34cm</td>
                    <td className="px-4 py-3 text-muted">36cm</td>
                    <td className="px-4 py-3 text-muted">38cm</td>
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="px-4 py-3 font-bold text-ink">Panjang Baju</td>
                    <td className="px-4 py-3 text-muted">52cm</td>
                    <td className="px-4 py-3 text-muted">54cm</td>
                    <td className="px-4 py-3 text-muted">56cm</td>
                  </tr>
                </tbody>
              </table>
            </ScrollCard>
          </div>
        </section>

        <section
          className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16"
          aria-label="Testimoni"
        >
          <ScrollHeading
            prefix="Testimoni"
            serifWord="Pelanggan"
            className="text-center font-display text-3xl font-extrabold md:text-4xl"
          />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <ScrollCard key={t.name} index={i}>
                <div className="flex h-full flex-col rounded-2xl border border-neutral-200 p-8 transition-transform duration-300 hover:-translate-y-1">
                  <p className="flex-1 text-sm leading-relaxed">
                    {"\u201C"}
                    {t.quote}
                    {"\u201D"}
                  </p>
                  <p className="mt-6 font-bold text-ink">{t.name}</p>
                  <p className="text-xs text-muted">{t.role}</p>
                </div>
              </ScrollCard>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
