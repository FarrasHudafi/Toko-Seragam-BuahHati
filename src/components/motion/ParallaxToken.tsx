"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

interface ParallaxTokenProps {
  children: ReactNode;
  /** Faktor kedalaman (-1.2 .. 1.2) */
  depth?: number;
  /** Rotasi awal (derajat) sebelum scroll */
  initialRotate?: number;
  /** Delay animasi masuk saat load (detik) */
  enterDelay?: number;
  className?: string;
}

const TOKEN_SPRING = { stiffness: 120, damping: 28, mass: 0.4 };

/**
 * ParallaxToken
 * Menggerakkan token dekoratif pada sumbu X, Y, dan rotasi proporsional
 * terhadap `depth` dengan peredaman spring halus.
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
  const smoothScrollY = useSpring(scrollY, TOKEN_SPRING);

  const x = useTransform(smoothScrollY, [0, 700], [0, 36 * depth]);
  const y = useTransform(smoothScrollY, [0, 700], [0, -135 * depth]);
  const rotate = useTransform(
    smoothScrollY,
    [0, 700],
    [initialRotate, initialRotate + 75 * depth],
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
      style={{ x, y, rotate }}
      initial={{ opacity: 0, scale: 0.75 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        delay: enterDelay,
        duration: 0.75,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
