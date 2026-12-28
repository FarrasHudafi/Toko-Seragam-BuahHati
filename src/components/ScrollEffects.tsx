"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown } from "./Icons";
import { useMotion } from "./motion/SmoothScroll";
import { usePreferences } from "@/context/PreferencesContext";

export default function ScrollEffects() {
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);
  const { scrollTo } = useMotion();
  const { tr } = usePreferences();

  useEffect(() => {
    const target = document.querySelector<HTMLElement>("main") ?? document.body;
    if (!target) return;

    const prefersReduced =
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let observer: IntersectionObserver | null = null;
    if (!prefersReduced) {
      observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !entry.target.classList.contains("cc-animate-in")) {
              entry.target.classList.add("cc-animate-in");
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
      );
    }

    const reveal = (el: HTMLElement) => {
      if (prefersReduced) el.classList.add("cc-animate-in");
      else observer?.observe(el);
    };

    // Reveal everything already in the DOM on mount / pathname change.
    target.querySelectorAll<HTMLElement>("[data-cc-animate]:not(.cc-animate-in)").forEach(reveal);

    // The [slug] category page renders its content client-side (useSearchParams + Suspense), so
    // its [data-cc-animate] node appears after this effect runs and would never be observed.
    // A MutationObserver catches any node added later and reveals it too, fixing the blank-first-load race.
    const mutationObserver = new MutationObserver(() => {
      target.querySelectorAll<HTMLElement>("[data-cc-animate]:not(.cc-animate-in)").forEach(reveal);
    });
    mutationObserver.observe(target, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label={tr("Kembali ke atas", "Back to top")}
      onClick={() => scrollTo(0)}
      className={`hp-back-to-top fixed bottom-[76px] right-4 z-30 grid h-12 w-12 place-items-center rounded-full border border-neutral-300 bg-white text-ink shadow-[0_4px_12px_rgba(0,0,0,0.15)] transition-all duration-200 ease-in-out hover:bg-ink hover:text-white ${showTop ? "is-visible scale-100" : "pointer-events-none scale-0"}`}
    >
      <ChevronDown className="h-5 w-5 rotate-180" />
    </button>
  );
}
