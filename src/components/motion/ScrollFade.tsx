"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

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
 * Fade dimulai HANYA setelah elemen bergerak dari posisi initial-nya —
 * tidak memudar saat page load.
 */
export function ScrollFade({
  children,
  fadeDistance = 0.5,
  distance = 40,
  className = "",
  style,
}: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.opacity = "1";
      el.style.transform = "none";
      return;
    }

    let ticking = false;
    let initialTop: number | null = null; // posisi natural saat load

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      // Simpan posisi awal (saat elemen pertama kali terlihat di viewport)
      if (initialTop === null) {
        initialTop = rect.top;
      }

      // Berapa px elemen sudah ter-scroll ke atas dari posisinya
      const scrolledUp = Math.max(0, initialTop - rect.top);

      // Progress: 0 = fully visible, 1 = fully hidden
      const maxScroll = vh * fadeDistance;
      const progress = Math.min(1, scrolledUp / maxScroll);

      el.style.opacity = String(1 - progress);
      el.style.transform = `translate3d(0, ${-progress * distance}px, 0)`;
      el.style.pointerEvents = progress > 0.9 ? "none" : "auto";
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      // Reset initialTop saat resize (posisi natural berubah)
      initialTop = null;
      update();
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [fadeDistance, distance]);

  return (
    <div
      ref={ref}
      className={`scroll-fade ${className}`}
      style={{ willChange: "transform, opacity", ...style }}
    >
      {children}
    </div>
  );
}
