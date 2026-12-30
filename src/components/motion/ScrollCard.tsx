"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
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

const SCROLL_SPRING = { stiffness: 120, damping: 28, mass: 0.35 };

/**
 * ScrollCard
 * Menganimasikan kartu secara kontinyu mengikuti scroll dengan peredaman spring:
 * - Masuk dari bawah viewport: glide halus berjenjang per kolom, scale 0.96 -> 1, opacity 0 -> 1
 * - Di tengah viewport: diam stabil penuh tanpa redup
 * - Keluar di atas viewport: drift sangat halus ke atas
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
    offset: ["start 0.96", "end 0.04"],
  });

  const smoothProgress = useSpring(scrollYProgress, SCROLL_SPRING);

  const col = index % 4;
  const entryY = 28 + col * 8;
  const exitY = -10 - col * 3;

  const y = useTransform(smoothProgress, [0, 0.24, 0.8, 1], [entryY, 0, 0, exitY]);
  const scale = useTransform(smoothProgress, [0, 0.24, 0.82, 1], [0.96, 1, 1, 0.985]);
  const opacity = useTransform(smoothProgress, [0, 0.2, 0.86, 1], [0, 1, 1, 0.92]);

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
      style={{ y, scale, opacity }}
    >
      {children}
    </MotionComp>
  );
}
