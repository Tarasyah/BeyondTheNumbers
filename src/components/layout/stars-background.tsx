// src/components/layout/stars-background.tsx
"use client";

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

const STAR_COUNT = 72;

export function StarsBackground() {
  const pathname = usePathname();
  const showStars = pathname === '/martyrs' || pathname === '/feed';

  // Deterministic pseudo-random stars to avoid layout shift and excessive DOM nodes
  const stars = useMemo(() => {
    return Array.from({ length: STAR_COUNT }, (_, i) => {
      const seed1 = ((i * 37 + 13) % 100);
      const seed2 = ((i * 73 + 29) % 100);
      const moveDuration = 45 + (i % 35);
      const twinkleDuration = 5 + (i % 6);
      const delay = -(i % 20);
      const sizeRem = 0.1 + ((i % 3) * 0.06);

      return {
        id: i,
        style: {
          animationDuration: `${moveDuration}s, ${twinkleDuration}s`,
          animationDelay: `${delay}s, ${delay / 2}s`,
          left: `${seed1}vw`,
          top: `${seed2}vh`,
          height: `${sizeRem}rem`,
          width: `${sizeRem}rem`,
        },
      };
    });
  }, []);

  if (!showStars) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <div className="relative w-full h-full">
        {stars.map((star) => (
          <span
            key={star.id}
            className="star absolute rounded-full bg-white will-change-transform"
            style={star.style}
          />
        ))}
      </div>
    </div>
  );
}
