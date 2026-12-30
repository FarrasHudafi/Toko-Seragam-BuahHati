"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface ScrollRevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/**
 * ScrollReveal
 * Reveal halus sekali jalan (fade + glide naik) untuk blok konten pada halaman beranda.
 * Menghormati `prefers-reduced-motion`.
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 24,
  className = "",
}: ScrollRevealProps) {
  const reduced = useReducedMotion() === true;

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.8, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
