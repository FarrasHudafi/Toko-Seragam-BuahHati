"use client";

import { useEffect } from "react";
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
import { useMotion } from "@/components/motion/SmoothScroll";
import KontakSection from "@/components/home/KontakSection";
import TentangSection from "@/components/home/TentangSection";
import UkuranSection from "@/components/home/UkuranSection";
import {
  NAV_FALLBACK_CATEGORIES,
  type CategoryId,
} from "@/data/catalog";
import { formatRupiah } from "@/lib/site";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences } from "@/context/PreferencesContext";

const smoothEase = [0.22, 1, 0.36, 1] as const;

const CATEGORY_IMAGES: Partial<Record<CategoryId, string>> = {
  sd: "/images/Frame.png",
  smp: "/images/Frame2.png",
  sma: "/images/Frame3.png",
  pramuka: "/images/Frame4.png",
};

const CATEGORY_LABELS: Partial<Record<CategoryId, { id: string; en: string }>> = {
  sd: { id: "SD (Merah Putih)", en: "Elementary (Red & White)" },
  smp: { id: "SMP (Putih Biru)", en: "Junior High (White & Navy)" },
  sma: { id: "SMA / SMK (Putih Abu-abu)", en: "High School (White & Grey)" },
  pramuka: { id: "Pramuka, Olahraga & Batik", en: "Scouts, Sports & Batik" },
};

const FEATURED = [
  {
    slug: "kemeja-sd-putih-lengan-pendek",
    name: { id: "Seragam SD Putih", en: "Elementary White Shirt" },
    image: "/images/Frame produk unggulan sd-original.png",
  },
  {
    slug: "celana-panjang-biru-smp",
    name: { id: "Seragam SMP Biru", en: "Junior High Navy Uniform" },
    image: "/images/Frame produk unggulan smp.png",
  },
  {
    slug: "celana-panjang-abu-sma",
    name: { id: "Seragam SMA Abu", en: "High School Grey Uniform" },
    image: "/images/Frame produk unggulan sma.png",
  },
  {
    slug: "setelan-pramuka-siaga",
    name: { id: "Setelan Pramuka", en: "Scout Uniform Set" },
    image: "/images/Frame produk unggulan pramuka.png",
  },
];

const TESTIMONIALS = [
  {
    quote: {
      id: "Seragam anak rapi sampai akhir tahun ajaran. Jahitan tidak menganga walau dicuci mingguan.",
      en: "My child's uniform stayed crisp until the end of the school year. The stitching holds up even with weekly washes.",
    },
    name: "Bu Rina",
    role: { id: "Orang tua siswa SD", en: "Elementary school parent" },
  },
  {
    quote: {
      id: "Pesan 120 pcs untuk sekolah, ukuran seragamnya konsisten. Gratis ongkir sesuai janji.",
      en: "Ordered 120 pcs for our school and sizing was consistent across the batch. Free shipping delivered as promised.",
    },
    name: "Pak Dedi",
    role: { id: "Wakil Kepala Sekolah", en: "Vice Principal" },
  },
  {
    quote: {
      id: "Tabel ukuran lengkap jadi tidak salah pilih. Blus anak saya pas sekali dipakai.",
      en: "The size chart is thorough so we never guess wrong. My daughter's blouse fits her perfectly.",
    },
    name: "Sari",
    role: { id: "Orang tua siswa SMP", en: "Junior high school parent" },
  },
];

export default function Home() {
  const { categories, products, productBySlug } = useCatalog();
  const { scrollTo } = useMotion();
  const { lang, tr } = usePreferences();
  const countFor = (id: CategoryId) =>
    products.filter((p) => p.categoryId === id).length;
  const reduced = useReducedMotion();
  const homeCats = categories.length > 0 ? categories : NAV_FALLBACK_CATEGORIES;

  useEffect(() => {
    const hash = window.location.hash;
    const t = setTimeout(() => {
      if (hash) scrollTo(hash);
      else scrollTo(0);
    }, 150);
    return () => clearTimeout(t);
  }, [scrollTo]);

  return (
    <>
      <section className="overflow-x-clip bg-white" aria-label={tr("Pengantar toko", "Store introduction")}>
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-14 md:grid-cols-[5fr_7fr] md:px-8 xl:px-16">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <HeroTitle
              key={lang}
              lines={
                lang === "en"
                  ? [
                      "Crisp uniforms,",
                      { text: "comfortable", serif: true },
                      "all day long.",
                    ]
                  : [
                      "Seragam rapi,",
                      { text: "nyaman dipakai", serif: true },
                      "seharian.",
                    ]
              }
              className="text-4xl font-black leading-[1.02] text-ink md:text-6xl"
            />
            <motion.div
              className="mt-6"
              initial={reduced ? false : { opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.85, ease: smoothEase }}
            >
              <MaskText
                key={`hero-sub-${lang}`}
                as="p"
                text={tr(
                  "Kualitas premium dengan bahan katun lembut dan jahitan tahan lama. Cocok untuk kebutuhan sekolah harian dan acara formal.",
                  "Premium quality with soft breathable cotton and durable stitching. Tailored for daily school wear and formal occasions.",
                )}
                className="max-w-md text-xs text-body md:text-sm"
              />
              <div className="mt-10 flex flex-wrap justify-center gap-4 md:justify-start">
                <Link
                  href="/kategori/semua"
                  className="group inline-flex items-center gap-3 rounded-full border border-ink px-7 py-3 text-sm font-bold uppercase tracking-wide text-ink transition-colors duration-300 hover:bg-ink hover:text-white"
                >
                  <span>{tr("Lihat Koleksi", "Explore Collection")}</span>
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
                  alt={tr("Siswa mengenakan seragam sekolah", "Students wearing school uniforms")}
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
        aria-label={tr("Belanja per kategori", "Shop by category")}
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16">
          <div className="mx-auto max-w-2xl text-center">
            <ScrollHeading
              prefix={tr("Belanja Berdasarkan", "Shop by")}
              serifWord={tr("Kategori", "Category")}
              className="font-display text-3xl font-black md:text-4xl"
            />
            <MaskText
              key={`cat-sub-${lang}`}
              as="p"
              text={tr(
                "Pilih kategori yang sesuai dengan kebutuhan sekolah atau organisasi Anda",
                "Pick the category that matches your school level or organization needs",
              )}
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
                      {CATEGORY_LABELS[c.id]?.[lang] ?? c.label}
                    </span>
                    <span className="text-xs text-muted">
                      {countFor(c.id)} {tr("item", "items")}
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
          aria-label={tr("Produk unggulan", "Featured products")}
        >
          <div className="mx-auto max-w-2xl text-center">
            <ScrollHeading
              prefix={tr("Produk", "Featured")}
              serifWord={tr("Unggulan", "Products")}
              className="font-display text-3xl font-black md:text-4xl"
            />
            <MaskText
              key={`feat-sub-${lang}`}
              as="p"
              text={tr(
                "Pilihan terbaik dari kami untuk kebutuhan sekolah harian",
                "Our top uniform picks crafted for everyday school comfort",
              )}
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
                            {tr("Lihat Detail", "View Details")}
                          </span>
                        </>
                      }
                    >
                      <Image
                        src={f.image}
                        alt={f.name[lang]}
                        fill
                        sizes="25vw"
                        className="object-cover"
                      />
                    </HoverTiltMedia>
                    <span className="mt-3 block font-display text-lg font-extrabold text-ink underline-offset-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:underline">
                      {f.name[lang]}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {tr("Ukuran", "Sizes")}: {sizeRange}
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
          aria-label={tr("Kenapa beli di sini", "Why choose us")}
        >
          <ScrollHeading
            prefix={tr("Kenapa Beli", "Why Choose")}
            serifWord={tr("di Sini?", "Us?")}
            className="text-center font-display text-3xl font-extrabold md:text-4xl"
          />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: tr("Bahan Awet Jahitan Kuat", "Durable Fabrics & Strong Stitching"),
                body: tr(
                  "Katun Oxford TC, drill dan rapih drill dipilih supaya adem, tidak mudah melar dan tahan dicuci berulang kali.",
                  "Breathable Oxford TC cotton and fine drill fabrics chosen to stay cool, keep their shape, and withstand weekly washes.",
                ),
              },
              {
                title: tr("Ukuran yang Pas", "Reliable, Consistent Sizing"),
                body:
                  lang === "en" ? (
                    <>
                      Complete size charts on every item, plus our{" "}
                      <Link href="/#ukuran" className="underline underline-offset-4">
                        measuring guide
                      </Link>{" "}
                      to help you pick the right fit.
                    </>
                  ) : (
                    <>
                      Tabel ukuran lengkap di setiap produk, plus{" "}
                      <Link href="/#ukuran" className="underline underline-offset-4">
                        panduan cara mengukur
                      </Link>{" "}
                      yang mudah diikuti.
                    </>
                  ),
              },
              {
                title: tr("Pesan Mudah, Dikirim Cepat", "Easy Ordering, Fast Shipping"),
                body: tr(
                  "Cukup pilih ukuran & jumlah, lalu pesan via WhatsApp. Pengiriman 2–5 hari kerja ke seluruh Indonesia.",
                  "Simply pick sizes & quantities and order via WhatsApp. Shipping takes 2–5 business days across Indonesia.",
                ),
              },
            ].map((item, i) => (
              <ScrollCard key={item.title} index={i}>
                <div className="flex h-full flex-col items-center gap-3 rounded-2xl border border-neutral-200 bg-soft p-8 text-center transition-transform duration-300 hover:-translate-y-1">
                  <span className="font-display text-xl font-black text-ink">
                    {item.title}
                  </span>
                  <p className="max-w-xs text-sm">{item.body}</p>
                </div>
              </ScrollCard>
            ))}
          </ul>
        </section>

        <UkuranSection />

        <section
          className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-16"
          aria-label={tr("Testimoni", "Testimonials")}
        >
          <ScrollHeading
            prefix={tr("Testimoni", "Customer")}
            serifWord={tr("Pelanggan", "Reviews")}
            className="text-center font-display text-3xl font-extrabold md:text-4xl"
          />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <ScrollCard key={t.name} index={i}>
                <div className="flex h-full flex-col rounded-2xl border border-neutral-200 p-8 transition-transform duration-300 hover:-translate-y-1">
                  <p className="flex-1 text-sm leading-relaxed">
                    {"\u201C"}
                    {t.quote[lang]}
                    {"\u201D"}
                  </p>
                  <p className="mt-6 font-bold text-ink">{t.name}</p>
                  <p className="text-xs text-muted">{t.role[lang]}</p>
                </div>
              </ScrollCard>
            ))}
          </ul>
        </section>

        <TentangSection />
        <KontakSection />
      </div>
    </>
  );
}
