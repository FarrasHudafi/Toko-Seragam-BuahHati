"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ScrollCardProps {
  children: ReactNode;
  /** Urutan kartu dalam grid untuk variasi kecepatan/kedalaman antar kolom */
  index?: number;
  /** Render sebagai `li` (default untuk grid ul) atau `div` */
  as?: "li" | "div";
  className?: string;
}

/**
 * ScrollCard
 * Menganimasikan kartu secara kontinyu 1:1 mengikuti scroll (reversible):
 * - Masuk dari bawah viewport: glide naik berjenjang (stagger per kolom), scale 0.93 -> 1, opacity 0.15 -> 1
 * - Di tengah viewport: diam stabil pada posisi & skala penuh
 * - Keluar di atas viewport: drift halus ke atas & scale 1 -> 0.97
 */
export function ScrollCard({
  children,
  index = 0,
  as = "li",
  className = "",
}: ScrollCardProps) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null);
  const reduced = useReducedMotion() === true;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.98", "end 0.02"],
  });

  const col = index % 4;
  const entryY = 44 + col * 14;
  const exitY = -14 - col * 6;

  const y = useTransform(scrollYProgress, [0, 0.24, 0.76, 1], [entryY, 0, 0, exitY]);
  const scale = useTransform(scrollYProgress, [0, 0.24, 0.78, 1], [0.93, 1, 1, 0.97]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.82, 1], [0.15, 1, 1, 0.65]);

  if (reduced) {
    return as === "li" ? (
      <li className={className}>{children}</li>
    ) : (
      <div className={className}>{children}</div>
    );
  }

  const MotionComp = as === "li" ? motion.li : motion.div;

  return (
    <MotionComp
      ref={ref}
      className={className}
      style={{ y, scale, opacity, willChange: "transform, opacity" }}
    >
      {children}
    </MotionComp>
  );
}
