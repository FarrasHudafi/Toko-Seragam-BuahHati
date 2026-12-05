"use client";

import { useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ScrollHeadingProps {
  /** Teks biasa sebelum kata aksen serif */
  prefix: string;
  /** Kata/frasa aksen serif miring yang ikut bergeser horizontal saat scroll */
  serifWord: string;
  as?: "h2" | "h3";
  className?: string;
  align?: "center" | "left";
}

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/**
 * ScrollHeading
 * Terinspirasi dari `.display-heading` + `.serif-word` di frein.me:
 * - Masuk viewport dengan fade + slide up halus
 * - Kata aksen `serifWord` melakukan horizontal scrub 1:1 mengikuti scroll
 */
export function ScrollHeading({
  prefix,
  serifWord,
  as: Tag = "h2",
  className = "",
  align = "center",
}: ScrollHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() === true;
  const inView = useInView(ref, { once: true, amount: 0.3 });

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const serifX = useTransform(scrollYProgress, [0, 1], [36, -14]);

  const Comp = Tag;

  if (reduced) {
    return (
      <div ref={ref} className={align === "center" ? "text-center" : "text-left"}>
        <Comp className={className}>
          {prefix}{" "}
          <span className="font-display italic font-normal">{serifWord}</span>
        </Comp>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`overflow-x-clip ${align === "center" ? "text-center" : "text-left"}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
        transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
        style={{ willChange: "transform, opacity" }}
      >
        <Comp className={className}>
          <span>{prefix} </span>
          <motion.span
            className="inline-block font-display italic font-normal"
            style={{ x: serifX, willChange: "transform" }}
          >
            {serifWord}
          </motion.span>
        </Comp>
      </motion.div>
    </div>
  );
}
