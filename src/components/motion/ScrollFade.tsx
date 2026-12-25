"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ScrollFadeProps {
  children: ReactNode;
  /** Jarak scroll (fraksi viewport) sebelum elemen sepenuhnya hilang. Default 0.5. */
  fadeDistance?: number;
  /** Jumlah px elemen bergeser saat fade (default 40). */
  distance?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * ScrollFade
 * Elemen hilang halus (opacity + translateY ke atas) saat di-scroll ke bawah.
 * MUNCUL LAGI saat scroll balik ke atas. Reversible.
 *
 * Fade dikendalikan MotionValue framer (per frame, tanpa CSS transition)
 * sehingga mengikuti scroll dengan mulus — tanpa lag/momentum seperti versi
 * listener manual sebelumnya.
 */
export function ScrollFade({
  children,
  fadeDistance = 0.5,
  distance = 40,
  className = "",
  style,
}: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() === true;

  const { scrollY } = useScroll();

  // Progress fade: 0 = sepenuhnya terlihat, 1 = sepenuhnya hilang.
  // Selesai setelah scroll sejauh fadeDistance × tinggi viewport.
  const progress = useTransform(scrollY, (v) => {
    if (typeof window === "undefined") return 0;
    const span = window.innerHeight * fadeDistance;
    return span > 0 ? Math.min(1, Math.max(0, v / span)) : 0;
  });

  const opacity = useTransform(progress, (p) => 1 - p);
  const y = useTransform(progress, (p) => -p * distance);

  // Matikan interaksi saat elemen praktis transparan (seperti versi lama).
  useMotionValueEvent(opacity, "change", (v) => {
    const el = ref.current;
    if (el) el.style.pointerEvents = v < 0.1 ? "none" : "auto";
  });

  return (
    <motion.div
      ref={ref}
      className={`scroll-fade ${className}`}
      style={
        reduced
          ? { opacity: 1, ...style }
          : { opacity, y, willChange: "transform, opacity", ...style }
      }
    >
      {children}
    </motion.div>
  );
}