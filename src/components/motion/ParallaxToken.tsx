"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ParallaxTokenProps {
  children: ReactNode;
  /** Faktor kedalaman (-1.2 .. 1.2) seperti `data-depth` di frein.me */
  depth?: number;
  /** Rotasi awal (derajat) sebelum scroll */
  initialRotate?: number;
  /** Delay animasi masuk saat load (detik) */
  enterDelay?: number;
  className?: string;
}

/**
 * ParallaxToken
 * Terinspirasi dari `.parallax-token` & `.work-orbit` di frein.me:
 * Menggerakkan elemen pada sumbu X, Y, dan rotasi proporsional terhadap `depth`
 * mengikuti scroll 1:1 tanpa lag.
 */
export function ParallaxToken({
  children,
  depth = 0.8,
  initialRotate = 0,
  enterDelay = 0.35,
  className = "",
}: ParallaxTokenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() === true;

  const { scrollY } = useScroll();

  // Formula terinspirasi frein.me (x = 45*depth, y = -160*depth, rot = 90*depth)
  // dalam rentang scroll 0..700px pertama
  const x = useTransform(scrollY, [0, 700], [0, 40 * depth]);
  const y = useTransform(scrollY, [0, 700], [0, -150 * depth]);
  const rotate = useTransform(
    scrollY,
    [0, 700],
    [initialRotate, initialRotate + 85 * depth],
  );

  if (reduced) {
    return (
      <div
        ref={ref}
        className={className}
        style={{ transform: `rotate(${initialRotate}deg)` }}
      >
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x, y, rotate, willChange: "transform" }}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        delay: enterDelay,
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
