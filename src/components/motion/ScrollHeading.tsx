"use client";

import { useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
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
const SCRUB_SPRING = { stiffness: 110, damping: 26, mass: 0.4 };

/**
 * ScrollHeading
 * - Masuk viewport dengan fade + slide up halus
 * - Kata aksen `serifWord` melakukan horizontal scrub lembut dengan peredaman spring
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
  const inView = useInView(ref, { once: true, amount: 0.2 });

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, SCRUB_SPRING);
  const serifX = useTransform(smoothProgress, [0, 1], [28, -12]);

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
        initial={{ opacity: 0, y: 24 }}
        animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
      >
        <Comp className={className}>
          <span>{prefix} </span>
          <motion.span
            className="inline-block font-display italic font-normal"
            style={{ x: serifX }}
          >
            {serifWord}
          </motion.span>
        </Comp>
      </motion.div>
    </div>
  );
}
