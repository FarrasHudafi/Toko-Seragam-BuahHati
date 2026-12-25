"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface MaskFadeProps {
  children: ReactNode;
  /** Delay (ms) sebelum animasi load dimulai. */
  delay?: number;
  /** Jarak scroll (fraksi vh) untuk wipe down penuh. Default 0.6. */
  fadeDistance?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * MaskFade
 * - Saat load: konten wipe UP dari bawah (translateY 115% → 0)
 * - Saat scroll ke bawah: konten wipe DOWN (translateY 0 → 115%) — reversible
 *
 * Menggunakan overflow:hidden mask di wrapper, konten di dalam di-
 * translate. Sama prinsipnya dengan HeroTitle tapi untuk gambar/element.
 */
export function MaskFade({
  children,
  delay = 400,
  fadeDistance = 0.6,
  className = "",
  style,
}: MaskFadeProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0); // 0 = visible, 1 = wiped down

  // Load: trigger after delay
  useEffect(() => {
    const id = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(id);
  }, [delay]);

  // Scroll-linked wipe down
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;
    let initialTop: number | null = null;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (initialTop === null) initialTop = rect.top;
      const scrolledUp = Math.max(0, initialTop - rect.top);
      setProgress(Math.min(1, scrolledUp / (vh * fadeDistance)));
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
    window.addEventListener("resize", () => { initialTop = null; update(); });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [fadeDistance]);

  const innerStyle: CSSProperties = ready
    ? {
        transform: `translateY(${progress * 115}%)`,
        transition: "transform 0.6s cubic-bezier(0.2, 0.75, 0.2, 1)",
      }
    : {
        transform: "translateY(115%)",
        transition: `transform 1s cubic-bezier(0.2, 0.75, 0.2, 1) ${delay}ms`,
      };

  return (
    <div ref={outerRef} className={`mask-fade ${className}`} style={{ overflow: "hidden", ...style }}>
      <div ref={innerRef} className="mask-fade-inner" style={innerStyle}>
        {children}
      </div>
    </div>
  );
}
