"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface ParallaxProps {
  children: ReactNode;
  /** -1.5..1.5 — arah & kekuatan pergeseran (0 = diam). */
  depth?: number;
  /** Pengali pixel (default 40). Naikkan untuk efek lebih kuat. */
  intensity?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Parallax
 * Menggeser elemen vertikal berdasarkan posisi pusatnya relatif ke pusat viewport,
 * dikali `depth`. Cocok untuk dekorasi & konten hero yang ingin tetap "hidup" saat scroll.
 *
 * Menggunakan native scroll event (passive) — bekerja baik dengan Lenis maupun tanpa.
 */
export function Parallax({
  children,
  depth = 0,
  intensity = 40,
  className = "",
  style,
}: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || depth === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      let p = (rect.top + rect.height / 2 - vh / 2) / (vh / 2);
      p = Math.max(-1.5, Math.min(1.5, p));
      el.style.transform = `translate3d(0, ${p * depth * intensity}px, 0)`;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    // Initial position
    update();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [depth, intensity]);

  return (
    <div
      ref={ref}
      className={`parallax ${className}`}
      style={{ willChange: "transform", ...style }}
    >
      {children}
    </div>
  );
}
