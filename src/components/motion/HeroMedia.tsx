"use client";

import type { ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface HeroMediaProps {
  children: ReactNode;
  className?: string;
}

/**
 * HeroMedia
 * Terinspirasi dari `.hero-collage` & `.hero-portrait` di frein.me:
 * - Saat load: masuk dari bawah dengan sedikit rotasi (y: 48px, rotate: 4deg -> 0)
 * - Saat scroll: bergerak dengan parallax ringan + rotasi halus 1:1 mengikuti scroll
 */
export function HeroMedia({ children, className = "" }: HeroMediaProps) {
  const reduced = useReducedMotion() === true;
  const { scrollY } = useScroll();

  const y = useTransform(scrollY, [0, 700], [0, 72]);
  const rotate = useTransform(scrollY, [0, 700], [0, 4]);
  const opacity = useTransform(scrollY, [0, 700], [1, 0.72]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      style={{ y, rotate, opacity, willChange: "transform, opacity" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 48, rotate: 4 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{
          delay: 0.18,
          duration: 0.95,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={className}
        style={{ willChange: "transform, opacity" }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
