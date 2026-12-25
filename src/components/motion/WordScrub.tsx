"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

interface WordScrubProps {
  text: string;
  className?: string;
}

/**
 * WordScrub
 * Terinspirasi dari `.about-manifesto` di frein.me:
 * Setiap kata dimulai dari opacity 0.22 dan menyala ke opacity 1 secara
 * berurutan mengikuti progres scroll.
 */
export function WordScrub({ text, className = "" }: WordScrubProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion() === true;
  const words = text.split(" ");

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.88", "end 0.45"],
  });

  if (reduced) {
    return <p className={className}>{text}</p>;
  }

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = Math.min(1, start + 1.6 / words.length);
        return (
          <ScrubWord
            key={`${word}-${i}`}
            word={word}
            progress={scrollYProgress}
            range={[start, end]}
            isLast={i === words.length - 1}
          />
        );
      })}
    </p>
  );
}

function ScrubWord({
  word,
  progress,
  range,
  isLast,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  isLast: boolean;
}) {
  const opacity = useTransform(progress, range, [0.22, 1]);

  return (
    <motion.span style={{ opacity, willChange: "opacity" }}>
      {word}
      {isLast ? "" : " "}
    </motion.span>
  );
}
