"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface HoverTiltMediaProps {
  children: ReactNode;
  /** Elemen overlay (badge/pill) yang tetap tajam tanpa ikut membesar bersama gambar */
  overlay?: ReactNode;
  /** Sudut kemiringan 3D maksimum (derajat) saat pointer bergerak */
  maxTilt?: number;
  /** Skala zoom gambar saat hover */
  hoverScale?: number;
  /** Pergeseran kedalaman (px) gambar mengikuti pointer */
  parallaxOffset?: number;
  /** Tampilkan kilau cahaya dinamis mengikuti pointer */
  showSheen?: boolean;
  /** Kelas untuk frame luar */
  className?: string;
  /** Kelas untuk lapisan media di dalam frame */
  mediaClassName?: string;
}

const SPRING_CONFIG = { stiffness: 260, damping: 24, mass: 0.55 };
const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * HoverTiltMedia
 * Efek hover interaktif untuk showcase gambar di halaman awal:
 * - Kemiringan 3D magnetik mengikuti posisi kursor (pointer fine)
 * - Depth parallax halus + zoom lembut pada lapisan gambar
 * - Kilau cahaya specular dinamis yang menyapu permukaan gambar
 * - Menghormati `prefers-reduced-motion` dan aman untuk perangkat sentuh
 */
export function HoverTiltMedia({
  children,
  overlay,
  maxTilt = 7,
  hoverScale = 1.08,
  parallaxOffset = 8,
  showSheen = true,
  className = "",
  mediaClassName = "",
}: HoverTiltMediaProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion() === true;
  const [hovered, setHovered] = useState(false);

  const px = useMotionValue(0);
  const py = useMotionValue(0);

  const smoothX = useSpring(px, SPRING_CONFIG);
  const smoothY = useSpring(py, SPRING_CONFIG);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);
  const mediaX = useTransform(smoothX, [-0.5, 0.5], [-parallaxOffset, parallaxOffset]);
  const mediaY = useTransform(smoothY, [-0.5, 0.5], [-parallaxOffset, parallaxOffset]);

  const glintX = useTransform(smoothX, [-0.5, 0.5], ["12%", "88%"]);
  const glintY = useTransform(smoothY, [-0.5, 0.5], ["12%", "88%"]);
  const sheenBackground = useMotionTemplate`radial-gradient(circle at ${glintX} ${glintY}, rgba(255, 255, 255, 0.42) 0%, rgba(255, 203, 0, 0.14) 32%, rgba(255, 255, 255, 0) 68%)`;

  function handlePointerEnter(e: PointerEvent<HTMLSpanElement>) {
    if (reduced || e.pointerType === "touch") return;
    setHovered(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLSpanElement>) {
    if (reduced || e.pointerType === "touch" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
    px.set(nx);
    py.set(ny);
    if (!hovered) setHovered(true);
  }

  function handlePointerLeave() {
    setHovered(false);
    px.set(0);
    py.set(0);
  }

  if (reduced) {
    return (
      <span className={`relative block overflow-hidden ${className}`}>
        <span className={`relative block h-full w-full ${mediaClassName}`}>{children}</span>
        {overlay}
      </span>
    );
  }

  return (
    <motion.span
      ref={ref}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transformPerspective: 920,
        rotateX,
        rotateY,
        willChange: "transform",
      }}
      animate={{
        y: hovered ? -3 : 0,
      }}
      transition={{ duration: 0.35, ease: SMOOTH_EASE }}
      className={`relative block overflow-hidden transition-shadow duration-500 ${
        hovered ? "shadow-[0_20px_42px_-14px_rgba(0,0,0,0.18)]" : ""
      } ${className}`}
    >
      <motion.span
        style={{
          x: mediaX,
          y: mediaY,
          willChange: "transform",
        }}
        animate={{
          scale: hovered ? hoverScale : 1,
        }}
        transition={{ duration: 0.55, ease: SMOOTH_EASE }}
        className={`relative block h-full w-full ${mediaClassName}`}
      >
        {children}
      </motion.span>

      {showSheen && (
        <motion.span
          aria-hidden="true"
          style={{ background: sheenBackground }}
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: 0.32, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-10 mix-blend-soft-light"
        />
      )}

      {overlay}
    </motion.span>
  );
}
