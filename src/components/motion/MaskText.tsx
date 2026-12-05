"use client";

import { useRef } from "react";
import type { CSSProperties, ElementType } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface MaskTextProps {
  text: string;
  className?: string;
  /** Render as which tag (default "span") */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  style?: CSSProperties;
}

/**
 * MaskText
 * Whole-block mask reveal — same animation family as HeroTitle:
 * - Saat masuk viewport: teks wipe UP (translateY 100% → 0), sekali saja
 * - Saat di-scroll melewati atas viewport: teks wipe DOWN (0 → 105%), reversible
 *
 * Wipe scroll memakai MotionValue framer (di-apply per frame tanpa CSS
 * transition), jadi mengikuti scroll dengan mulus. Karena berbasis posisi
 * elemen terhadap viewport (bukan scroll absolut sejak load), elemen yang
 * berada di bawah fold tidak lagi "terwipe" sebelum sempat terlihat.
 * Menghormati prefers-reduced-motion.
 */
export function MaskText({
  text,
  className = "",
  as: Tag = "span",
  style,
}: MaskTextProps) {
  // Tipe ref mengikuti ekspektasi JSX untuk tag dinamis (ElementType).
  // Aman: ref hanya dipakai framer untuk mengukur posisi (Element), bukan
  // akses properti DOM spesifik.
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion() === true;

  // Reveal sekali saat elemen masuk viewport (pengamatan pada elemen luar,
  // bukan span yang di-transform, agar posisi ukur stabil).
  const inView = useInView(ref, {
    once: true,
    amount: 0.1,
    margin: "0px 0px -40px 0px",
  });

  // progress 0: atas elemen tepat di garis atas viewport — 1: bawah elemen ikut
  // lewat garis atas (elemen habis di-scroll keluar). Sebelum progress 0 (mis.
  // reload saat elemen masih di bawah fold) nilai ter-clamp di 0 → tidak
  // terwipe sebelum sempat terlihat; wipe hanya terjadi saat di-scroll keluar.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  // TANPA spring tambahan: Lenis sudah menghaluskan posisi scroll, jadi wipe
  // 1:1 terhadap progress terasa halus DAN sinkron. Spring di atas Lenis
  // justru membuat wipe "trailing" (terasa perlu scroll lebih jauh).
  // Wipe down selesai setelah ~0.5 viewport scroll melewati posisi awal.
  const wipeY = useTransform(scrollYProgress, [0, 0.5], ["0%", "105%"]);

  // Tag dinamis (h1/h2/p/…): cast ke ElementType agar props JSX/ref longgar
  // tanpa perlu `any`.
  const Comp: ElementType = Tag;

  if (reduced) {
    return (
      <Comp ref={ref} className={`mask-text ${className}`} style={style}>
        {text}
      </Comp>
    );
  }

  return (
    <Comp ref={ref} className={`mask-text ${className}`} style={style}>
      <span
        style={{
          display: "inline-block",
          overflow: "hidden",
          paddingBlock: "0.15em",
          marginBlock: "-0.15em",
        }}
      >
        {/* Lapisan scroll: wipe down (motion value, tanpa transisi CSS) */}
        <motion.span style={{ display: "inline-block", y: wipeY, willChange: "transform" }}>
          {/* Lapisan reveal: wipe up saat masuk viewport */}
          <motion.span
            style={{ display: "inline-block", willChange: "transform" }}
            initial={{ y: "115%" }}
            animate={inView ? { y: "0%" } : { y: "115%" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            {text}
          </motion.span>
        </motion.span>
      </span>
    </Comp>
  );
}