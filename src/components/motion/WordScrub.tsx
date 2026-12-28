"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

interface WordScrubProps {
  text: string;
  className?: string;
}

const SCRUB_SPRING = { stiffness: 120, damping: 28, mass: 0.35 };

/**
 * WordScrub
 * Setiap kata dimulai dari opacity 0.24 dan menyala ke opacity 1 secara
 * berurutan mengikuti progres scroll yang dihaluskan dengan spring.
 * Tanpa `will-change` per kata agar tidak membebani memori GPU.
 */
export function WordScrub({ text, className = "" }: WordScrubProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion() === true;
  const words = text.split(" ");

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "end 0.48"],
  });

  const smoothProgress = useSpring(scrollYProgress, SCRUB_SPRING);

  if (reduced) {
    return <p className={className}>{text}</p>;
  }

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = Math.min(1, start + 1.8 / words.length);
        return (
          <ScrubWord
            key={`${word}-${i}`}
            word={word}
            progress={smoothProgress}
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
  const opacity = useTransform(progress, range, [0.24, 1]);

  return (
    <motion.span style={{ opacity }}>
      {word}
      {isLast ? "" : " "}
    </motion.span>
  );
}
