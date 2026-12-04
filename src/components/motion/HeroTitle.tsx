"use client";

import { useEffect, useRef, useState } from "react";

export type TitleLine = string | { text: string; serif?: boolean };

interface HeroTitleProps {
  lines: TitleLine[];
  className?: string;
}

/**
 * HeroTitle
 * - Saat load: line-by-line mask reveal (wipe UP, staggered)
 * - Saat scroll ke bawah: line-by-line mask reveal (wipe DOWN, staggered, reversible)
 */
export function HeroTitle({ lines, className = "" }: HeroTitleProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  const [ready, setReady] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0); // 0 = visible, 1 = all hidden

  // Initial reveal on load
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Scroll-linked wipe down
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;
    let initialTop: number | null = null;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      if (initialTop === null) initialTop = rect.top;

      // How far has it been scrolled up from its initial position?
      const scrolledUp = Math.max(0, initialTop - rect.top);
      // Full wipe happens over 60% of viewport height
      const progress = Math.min(1, scrolledUp / (vh * 0.6));

      setScrollProgress(progress);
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
  }, []);

  // Calculate per-line staggered progress (0 = fully visible, 1 = wiped down)
  const getLineProgress = (lineIndex: number) => {
    // Each line starts wiping slightly after the previous one
    const stagger = lines.length > 1 ? lineIndex / (lines.length * 2.5) : 0;
    const raw = scrollProgress * 2 - stagger;
    return Math.max(0, Math.min(1, raw));
  };

  return (
    <h1 ref={containerRef} className={`hero-title font-display ${className}`}>
      {lines.map((line, i) => {
        const text = typeof line === "string" ? line : line.text;
        const serif = typeof line !== "string" && line.serif;
        const lineProg = getLineProgress(i);

        // Combine: initial reveal (translateY 115% → 0) + scroll wipe down (0 → 115%)
        // After load animation completes, only scroll takes over
        const initialOffset = ready ? 0 : 115; // %
        const scrollOffset = lineProg * 115; // %

        return (
          <span key={i} className="title-line-mask">
            <span
              className={`title-line ${ready ? "is-in" : ""} ${serif ? "font-display italic font-normal" : ""}`}
              style={{
                transform: ready
                  ? `translateY(${scrollOffset}%)`
                  : `translateY(${initialOffset}%)`,
                opacity: 1 - lineProg * 0.5,
                transition: ready
                  ? "transform 0.6s cubic-bezier(0.2, 0.75, 0.2, 1), opacity 0.6s ease"
                  : `transform 1s cubic-bezier(0.2, 0.75, 0.2, 1) ${120 + i * 110}ms`,
              }}
            >
              {text}
            </span>
          </span>
        );
      })}
    </h1>
  );
}
