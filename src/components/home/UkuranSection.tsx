"use client";

import { RulerIcon } from "@/components/Icons";
import { ScrollCard } from "@/components/motion/ScrollCard";
import { ScrollHeading } from "@/components/motion/ScrollHeading";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { WordScrub } from "@/components/motion/WordScrub";
import { SIZE_TABLE } from "@/data/catalog";
import { usePreferences } from "@/context/PreferencesContext";

const POINTS = [
  {
    n: "01",
    t: { id: "Lingkar Dada", en: "Chest Width" },
    d: {
      id: "Lingkarkan pita ukur di bagian dada terlebar, melewati bawah ketiak. Jaga pita tetap mendatar dan tidak menekan tubuh. Sisakan ruang gerak saat memilih ukuran pakaian.",
      en: "Wrap a measuring tape around the fullest part of the chest under the arms. Keep it level and comfortable, leaving room for easy movement.",
    },
  },
  {
    n: "02",
    t: { id: "Panjang Baju", en: "Shirt Length" },
    d: {
      id: "Ukur dari titik bahu dekat pangkal leher hingga batas bawah baju yang diinginkan. Anak berdiri tegak. Anda juga dapat mengukur baju yang sudah pas sebagai pembanding.",
      en: "Measure from the shoulder near the neckline straight down to the desired hem while standing tall, or compare against a shirt that already fits well.",
    },
  },
  {
    n: "03",
    t: { id: "Panjang Lengan", en: "Sleeve Length" },
    d: {
      id: "Dari titik pertemuan lengan dengan bahu hingga pergelangan tangan. Jika anak memiliki postur lebih tinggi, pertimbangkan untuk menambah 1 sampai 2 cm pada lengan.",
      en: "Measure from the shoulder seam down to the wrist. For taller students, consider adding 1 to 2 cm for extra comfort.",
    },
  },
];

const TIPS = [
  {
    t: { id: "Pilih ukuran lebih besar", en: "Size up when in between" },
    d: {
      id: "Jika anak berada di batas antara dua ukuran, pilih ukuran yang lebih besar agar lebih nyaman digunakan sehari-hari.",
      en: "If your child falls between two sizes, pick the larger size so the uniform stays comfortable throughout the school year.",
    },
  },
  {
    t: { id: "Ukur di atas pakaian tipis", en: "Measure over light clothing" },
    d: {
      id: "Jangan mengukur langsung pada kulit. Gunakan pita pengukur di atas kaos tipis untuk hasil yang lebih akurat.",
      en: "Measure over a thin undershirt rather than bare skin to get an accurate everyday fit.",
    },
  },
  {
    t: { id: "Toleransi 1 sampai 2 cm", en: "1 to 2 cm garment tolerance" },
    d: {
      id: "Perbedaan 1 sampai 2 cm antara ukuran tabel dan produk jadi adalah normal. Hal ini tergantung pada proses finishing kain.",
      en: "A 1 to 2 cm variance between chart measurements and the finished garment is normal due to fabric finishing.",
    },
  },
];

export default function UkuranSection() {
  const { lang, tr } = usePreferences();

  return (
    <section
      id="ukuran"
      aria-label={tr("Panduan ukuran", "Size guide")}
      className="mx-auto max-w-[1440px] scroll-mt-24 px-4 md:px-8 xl:px-16"
    >
      <div className="mx-auto max-w-2xl text-center">
        <ScrollHeading
          prefix={tr("Panduan", "Size")}
          serifWord={tr("Ukuran", "Guide")}
          className="font-display text-3xl font-black md:text-4xl"
        />
        <WordScrub
          key={`ukuran-scrub-${lang}`}
          text={tr(
            "Pastikan ukuran seragam anak Anda pas nyaman. Gunakan pita pengukur di atas pakaian tipis untuk hasil akurat. Tabel di bawah ini merupakan panduan umum dan dapat berbeda-beda tergantung jenis bahan dan gaya potongan.",
            "Make sure your child's uniform fits comfortably all day. Measure over light clothing for accuracy. The chart below serves as a general guide and may vary slightly by fabric and cut.",
          )}
          className="mt-3 text-sm leading-relaxed text-body"
        />
      </div>

      {/* Cara mengukur */}
      <div className="mt-14 grid gap-10 md:grid-cols-[1fr_1.2fr] md:items-center">
        <ScrollCard as="div" index={0} className="rounded-2xl border border-neutral-200 bg-soft p-6">
          <svg
            viewBox="0 0 200 260"
            className="mx-auto h-80"
            role="img"
            aria-label={tr(
              "Titik pengukuran: dada, panjang baju, lengan",
              "Measurement points: chest, shirt length, sleeve",
            )}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="M62 34 L82 24 H118 L138 34 L172 62 L154 92 L138 80 V176 H62 V80 L46 92 L28 62 Z" fill="var(--paper)" />
            <path d="M82 24 Q100 52 118 24" />
            <line x1="62" y1="104" x2="138" y2="104" stroke="#bd2949" strokeDasharray="4 4" />
            <line x1="100" y1="46" x2="100" y2="176" stroke="currentColor" strokeDasharray="4 4" />
            <line x1="138" y1="34" x2="172" y2="62" stroke="#0f766e" strokeWidth="3" />
            <text x="10" y="108" fontSize="12" fill="#bd2949" stroke="none" fontFamily="Helvetica, Arial">1</text>
            <text x="106" y="140" fontSize="12" fill="currentColor" stroke="none" fontFamily="Helvetica, Arial">2</text>
            <text x="160" y="40" fontSize="12" fill="#0f766e" stroke="none" fontFamily="Helvetica, Arial">3</text>
          </svg>
        </ScrollCard>
        <ScrollReveal delay={0.08}>
          <h3 className="font-display text-2xl font-black">
            {tr("Cara Mengukur", "How to Measure")}
          </h3>
          <ol className="mt-6 space-y-6">
            {POINTS.map((s) => (
              <li key={s.n} className="flex gap-5">
                <span className="font-display text-4xl font-black text-ink">{s.n}</span>
                <div>
                  <h4 className="font-display text-xl font-extrabold text-ink">{s.t[lang]}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-body">{s.d[lang]}</p>
                </div>
              </li>
            ))}
          </ol>
        </ScrollReveal>
      </div>

      {/* Tabel ukuran umum */}
      <ScrollReveal className="mt-14">
        <h3 className="flex items-center gap-3 font-display text-2xl font-black">
          <RulerIcon className="h-6 w-6" /> {tr("Tabel Ukuran Umum", "General Size Chart")}
        </h3>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">
              {tr("Tabel ukuran umum dalam sentimeter", "General size chart in centimeters")}
            </caption>
            <thead className="bg-soft text-xs uppercase text-ink">
              <tr>
                <th className="p-4">{tr("Ukuran", "Size")}</th>
                <th className="p-4">{tr("Lebar Dada (cm)", "Chest Width (cm)")}</th>
                <th className="p-4">{tr("Panjang Baju (cm)", "Shirt Length (cm)")}</th>
                <th className="p-4">{tr("Panjang Lengan (cm)", "Sleeve Length (cm)")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-ink">
              {SIZE_TABLE.map((r) => (
                <tr key={r.size}>
                  <td className="p-4 font-bold">{r.size}</td>
                  <td className="p-4">{r.chest}</td>
                  <td className="p-4">{r.length}</td>
                  <td className="p-4">{r.sleeve}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-body">
          <span className="font-bold text-ink">{tr("Catatan:", "Note:")}</span>{" "}
          {tr(
            "panduan umum untuk baju lengan panjang. Lebar dada diukur mendatar dari ketiak ke ketiak pada pakaian; nilainya setengah lingkar dada pakaian, bukan tubuh. Pilih lingkar dada pakaian yang lebih besar dari tubuh agar leluasa. Usia hanya perkiraan.",
            "general guide for long-sleeve shirts. Chest width is measured flat armpit-to-armpit on the garment (half chest circumference). Pick a garment chest larger than body measurement for comfort. Ages are estimates only.",
          )}
        </p>
      </ScrollReveal>

      {/* Tips pemilihan ukuran */}
      <div className="mt-14">
        <h3 className="font-display text-2xl font-black">
          {tr("Tips Pemilihan Ukuran", "Sizing Tips")}
        </h3>
        <ul className="mt-6 grid gap-6 lg:grid-cols-3">
          {TIPS.map((t, i) => (
            <ScrollCard key={t.t.id} index={i}>
              <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <h4 className="font-display text-xl font-extrabold text-ink">{t.t[lang]}</h4>
                <p className="mt-3 text-sm leading-relaxed text-body">{t.d[lang]}</p>
              </div>
            </ScrollCard>
          ))}
        </ul>
      </div>
    </section>
  );
}