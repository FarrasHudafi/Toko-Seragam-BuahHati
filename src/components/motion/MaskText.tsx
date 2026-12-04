"use client";

import { useRef, useState, useEffect } from "react";
import type { CSSProperties } from "react";

interface MaskTextProps {
  text: string;
  className?: string;
  /** Render as which tag (default "span") */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  style?: CSSProperties;
}

/**
 * MaskText
 * Whole-block mask reveal — same animation family as HeroTitle:
 * - On scroll into view: text wipes UP (translateY 100% → 0)
 * - On scroll out of view: text wipes DOWN (0 → 100%), reversible
 * - Respects prefers-reduced-motion
 */
export function MaskText({
  text,
  className = "",
  as: Tag = "span",
  style,
}: MaskTextProps) {
  const ref = useRef<any>(null);
  const [inView, setInView] = useState(false);
  const [scrollOut, setScrollOut] = useState(0); // 0 = visible, 1 = fully wiped

  // IntersectionObserver: trigger reveal when element enters viewport
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll-linked wipe down (reversible)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;
    let initialTop: number | null = null;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      if (initialTop === null) initialTop = rect.top;

      const scrolledUp = Math.max(0, initialTop! - rect.top);
      const progress = Math.min(1, scrolledUp / (vh * 0.45));
      setScrollOut(progress);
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

    const onResize = () => {
      initialTop = null;
      update();
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    return (
      <Tag ref={ref} className={`mask-text ${className}`} style={style}>
        {text}
      </Tag>
    );
  }

  // translateY: 100% = hidden below, 0 = visible, positive on wipe down
  const translateY = !inView ? 100 : scrollOut * 100;

  return (
    <Tag ref={ref} className={`mask-text ${className}`} style={style}>
      <span
        style={{ display: "inline-block", overflow: "hidden" }}
        aria-hidden={false}
      >
        <span
          style={{
            display: "inline-block",
            transform: `translateY(${translateY}%)`,
            transition: inView
              ? "transform 0.7s cubic-bezier(0.2, 0.75, 0.2, 1)"
              : "transform 0.4s ease",
          }}
        >
          {text}
        </span>
      </span>
    </Tag>
  );
}
