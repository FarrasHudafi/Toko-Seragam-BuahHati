import type { ReactNode } from "react";

interface StickyStackProps {
  items: ReactNode[];
  /** Offset top kartu pertama (px). */
  topOffset?: number;
  /** Offset tambahan tiap kartu (px) — efek "deck" bertingkat. */
  step?: number;
  className?: string;
}

/**
 * StickyStack
 * Menumpuk kartu: tiap kartu `position: sticky` dengan `top` sedikit berbeda,
 * sehingga saat di-scroll kartu berikutnya menutupi yang sebelumnya.
 */
export function StickyStack({
  items,
  topOffset = 96,
  step = 22,
  className = "",
}: StickyStackProps) {
  return (
    <div className={`sticky-stack ${className}`}>
      {items.map((item, i) => (
        <article
          key={i}
          className="sticky-card"
          style={{ top: `${topOffset + i * step}px` }}
        >
          {item}
        </article>
      ))}
    </div>
  );
}
