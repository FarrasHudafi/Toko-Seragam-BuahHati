"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

export type TitleLine = string | { text: string; serif?: boolean };

interface HeroTitleProps {
  lines: TitleLine[];
  className?: string;
}

type ScrollProgress = ReturnType<typeof useScroll>["scrollYProgress"];

/**
 * HeroTitle
 * - Saat load: line-by-line mask reveal (wipe UP, staggered)
 * - Saat scroll ke bawah: line-by-line mask wipe DOWN (staggered, reversible)
 *
 * Nilai scroll dikendalikan framer-motion MotionValue (di-apply per frame
 * tanpa CSS transition pada properti scroll), sehingga teks mengikuti scroll
 * dengan mulus — tanpa lag atau efek "mantul" seperti versi listener manual.
 */
export function HeroTitle({ lines, className = "" }: HeroTitleProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion() === true;

  // progress 0: atas judul tepat di garis atas viewport
  // progress 1: bawah judul ikut lewat garis atas (judul habis di-scroll keluar)
  // Sebelum progress 0 — mis. baru reload di posisi paling atas — nilai ter-clamp
  // di 0, jadi teks utuh terlihat dan wipe HANYA berjalan saat di-scroll.
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  // TANPA spring tambahan: Lenis sudah menghaluskan posisi scroll, jadi wipe
  // 1:1 terhadap progress terasa halus DAN sinkron. Spring di atas Lenis
  // justru membuat wipe "trailing" (terasa perlu scroll lebih jauh).
  return (
    <h1 ref={containerRef} className={`hero-title font-display ${className}`}>
      {lines.map((line, i) => {
        const text = typeof line === "string" ? line : line.text;
        const serif = typeof line !== "string" && line.serif === true;
        return (
          <HeroLine
            key={i}
            text={text}
            serif={serif}
            index={i}
            total={lines.length}
            progress={scrollYProgress}
            reduced={reduced}
          />
        );
      })}
    </h1>
  );
}

function HeroLine({
  text,
  serif,
  index,
  total,
  progress,
  reduced,
}: {
  text: string;
  serif: boolean;
  index: number;
  total: number;
  progress: ScrollProgress;
  reduced: boolean;
}) {
  // Stagger per baris: baris berikutnya mulai wipe sedikit terlambat.
  // Jendela dikompresi — baris terakhir selesai di ~0.52 (sebelumnya 0.63),
  // jadi seluruh teks hilang dalam ~setengah rentang scroll dan tidak terasa
  // "menunggu" digulir sampai bawah.
  const start = total > 1 ? index * 0.06 : 0;
  const end = start + 0.4;

  // 135% (bukan 115%): mask punya padding-bottom 0.3em untuk descender,
  // jadi jarak wipe harus ikut membesar agar teks benar-benar tersembunyi.
  const wipeY = useTransform(progress, [start, end], ["0%", "135%"]);
  const wipeOpacity = useTransform(progress, [start, end], [1, 0.5]);

  if (reduced) {
    return (
      <span className="title-line-mask">
        <span className={`block ${serif ? "font-display italic font-normal" : ""}`}>
          {text}
        </span>
      </span>
    );
  }

  return (
    <span className="title-line-mask">
      {/* Lapisan scroll: wipe down mengikuti scrollYProgress (motion value, tanpa transisi CSS) */}
      <motion.span
        className="block"
        style={{ y: wipeY, opacity: wipeOpacity, willChange: "transform, opacity" }}
      >
        {/* Lapisan reveal load: wipe up dari bawah mask, staggered */}
        <motion.span
          className={`block ${serif ? "font-display italic font-normal" : ""}`}
          style={{ willChange: "transform" }}
          initial={{ y: "135%" }}
          animate={{ y: "0%" }}
          transition={{
            delay: 0.12 + index * 0.11,
            duration: 1,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {text}
        </motion.span>
      </motion.span>
    </span>
  );
}