"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "./SmoothScroll";

/**
 * ScrollProgress
 * Garis tipis di atas halaman yang `scaleX`-nya mengikuti posisi scroll.
 * Menggunakan transform langsung di layer compositor (tanpa re-render React).
 */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  const { subscribe } = useMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return subscribe(({ progress }) => {
      el.style.transform = `scaleX(${progress})`;
    });
  }, [subscribe]);

  return (
    <div
      ref={ref}
      className="fixed top-0 left-0 z-[80] h-[3px] w-full origin-left bg-brand"
      style={{
        transform: "scaleX(0)",
        willChange: "transform",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    />
  );
}
