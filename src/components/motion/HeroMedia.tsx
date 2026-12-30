"use client";

import type { ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

interface HeroMediaProps {
  children: ReactNode;
  className?: string;
}

const PARALLAX_SPRING = { stiffness: 130, damping: 30, mass: 0.35 };

/**
 * HeroMedia
 * - Saat load: masuk dari bawah dengan sedikit rotasi (y: 44px, rotate: 3deg -> 0)
 * - Saat scroll: bergerak dengan parallax ringan + rotasi halus berperedaman spring
 */
export function HeroMedia({ children, className = "" }: HeroMediaProps) {
  const reduced = useReducedMotion() === true;
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, PARALLAX_SPRING);

  const y = useTransform(smoothScrollY, [0, 700], [0, 60]);
  const rotate = useTransform(smoothScrollY, [0, 700], [0, 3]);
  const opacity = useTransform(smoothScrollY, [0, 700], [1, 0.8]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div style={{ y, rotate, opacity }}>
      <motion.div
        initial={{ opacity: 0, y: 44, rotate: 3 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{
          delay: 0.16,
          duration: 0.95,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={className}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
