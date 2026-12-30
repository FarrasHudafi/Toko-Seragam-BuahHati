"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { cancelFrame, frame } from "framer-motion";
import Lenis from "lenis";

export interface ScrollFrameData {
  scroll: number;
  velocity: number;
  progress: number;
}

type ScrollListener = (data: ScrollFrameData) => void;

interface MotionContextValue {
  subscribe: (listener: ScrollListener) => () => void;
  scrollTo: (
    target: string | number | HTMLElement,
    options?: { offset?: number },
  ) => void;
}

const MotionContext = createContext<MotionContextValue | null>(null);

/**
 * SmoothScroll
 * Inisialisasi Lenis yang disinkronkan langsung ke loop RAF Framer Motion
 * (`frame.update`) agar animasi `useScroll` selalu sefase (tanpa micro-jitter).
 * Fallback ke native scroll jika `prefers-reduced-motion` aktif.
 */
export function SmoothScroll({
  children,
  smooth = true,
}: {
  children: ReactNode;
  smooth?: boolean;
}) {
  const listenersRef = useRef<Set<ScrollListener>>(new Set());
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    lenisRef.current?.resize();
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (smooth && !prefersReduced) {
      const lenis = new Lenis({
        autoRaf: false,
        lerp: 0.065,
        smoothWheel: true,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.5,
        anchors: true,
      });
      lenisRef.current = lenis;

      const onFrame = (data: { timestamp: number }) => {
        lenis.raf(data.timestamp);
      };
      frame.update(onFrame, true);

      lenis.on("scroll", (e: { scroll: number; velocity: number }) => {
        const max =
          document.documentElement.scrollHeight - window.innerHeight;
        listenersRef.current.forEach((cb) =>
          cb({
            scroll: e.scroll,
            velocity: e.velocity,
            progress: max > 0 ? Math.min(e.scroll / max, 1) : 0,
          }),
        );
      });

      // Recalculate Lenis bounds when async content (catalog, images) changes page height.
      let resizeRaf = 0;
      const ro =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              if (resizeRaf) return;
              resizeRaf = requestAnimationFrame(() => {
                resizeRaf = 0;
                lenis.resize();
              });
            })
          : null;
      ro?.observe(document.body);

      return () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        ro?.disconnect();
        cancelFrame(onFrame);
        lenis.destroy();
        lenisRef.current = null;
      };
    }

    // Fallback: native scroll
    const emit = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      listenersRef.current.forEach((cb) =>
        cb({
          scroll: window.scrollY,
          velocity: 0,
          progress: max > 0 ? Math.min(window.scrollY / max, 1) : 0,
        }),
      );
    };
    emit();
    window.addEventListener("scroll", emit, { passive: true });
    window.addEventListener("resize", emit);
    return () => {
      window.removeEventListener("scroll", emit);
      window.removeEventListener("resize", emit);
    };
  }, [smooth]);

  const subscribe = useCallback((listener: ScrollListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const scrollTo = useCallback(
    (
      target: string | number | HTMLElement,
      options?: { offset?: number },
    ) => {
      const lenis = lenisRef.current;
      if (typeof target === "string") {
        if (lenis) lenis.scrollTo(target, { offset: options?.offset ?? 0 });
        else document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (typeof target === "number") {
        if (lenis) lenis.scrollTo(target, { offset: options?.offset ?? 0 });
        else window.scrollTo({ top: target, behavior: "smooth" });
        return;
      }
      if (target instanceof HTMLElement) {
        const offset = options?.offset ?? 0;
        const y = target.getBoundingClientRect().top + window.scrollY - offset;
        if (lenis) lenis.scrollTo(y, { offset: 0 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      }
    },
    [],
  );

  const value = useMemo(() => ({ subscribe, scrollTo }), [subscribe, scrollTo]);

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

/** Hook untuk mengakses scroll context. Fallback ke native scroll jika provider tidak ada. */
export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (ctx) return ctx;

  // Fallback tanpa provider
  const listeners = new Set<ScrollListener>();
  return {
    subscribe: (listener: ScrollListener) => {
      listeners.add(listener);
      let rafId = 0;
      const update = () => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          const max = document.documentElement.scrollHeight - window.innerHeight;
          listener({
            scroll: window.scrollY,
            velocity: 0,
            progress: max > 0 ? Math.min(window.scrollY / max, 1) : 0,
          });
        });
      };
      update();
      window.addEventListener("scroll", update, { passive: true });
      return () => {
        listeners.delete(listener);
        cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", update);
      };
    },
    scrollTo: (target, options) => {
      if (typeof target === "string")
        document
          .querySelector(target)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      else if (typeof target === "number")
        window.scrollTo({ top: target, behavior: "smooth" });
      else if (target instanceof HTMLElement) {
        const offset = options?.offset ?? 0;
        window.scrollTo({
          top: target.getBoundingClientRect().top + window.scrollY - offset,
          behavior: "smooth",
        });
      }
    },
  };
}
