"use client";

/**
 * MosaicReveal — tile-by-tile unveil
 * -----------------------------------------------------------------
 * Covers its children with a grid of ink/primary squares that dissolve
 * in a deterministic, scattered order (same `mosaicRand` hash as the
 * Impact + Programs boards, so server and client always agree).
 *
 * - Pure opacity/scale on tiles → GPU-cheap, no layout work.
 * - `trigger="view"` plays once on scroll-in; `"mount"` plays on mount
 *   (use inside AnimatePresence panels such as MegaPanel).
 * - prefers-reduced-motion → no cover is rendered at all.
 * - The grid is `aria-hidden` and `pointer-events-none`.
 */

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { mosaicRand } from "@/components/pages/home/mosaic";

const EASE = [0.16, 1, 0.3, 1] as const;

// Cover palette, weighted: mostly ink, some primary, a few tints.
function tileClass(v: number) {
  if (v < 0.5) return "bg-ink";
  if (v < 0.85) return "bg-primary";
  return "bg-primary/60";
}

interface MosaicRevealProps {
  children: ReactNode;
  /** Tiles per row. Rows follow from `aspect-square` tiles + `rows`. */
  cols?: number;
  rows?: number;
  /** Seconds before the first tile starts dissolving. */
  delay?: number;
  /** Max extra seconds a tile can wait (scatter spread). */
  spread?: number;
  trigger?: "view" | "mount";
  className?: string;
}

export function MosaicReveal({
  children,
  cols = 8,
  rows = 5,
  delay = 0.05,
  spread = 0.6,
  trigger = "view",
  className = "",
}: MosaicRevealProps) {
  const reduceMotion = useReducedMotion();
  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return { r, c, v: mosaicRand(r, c), w: mosaicRand(r + 17, c + 5) };
  });

  const play =
    trigger === "mount"
      ? { animate: { opacity: 0, scale: 0.6 } }
      : {
          whileInView: { opacity: 0, scale: 0.6 },
          viewport: { once: true, margin: "-10% 0px" },
        };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
          }}
        >
          {tiles.map((t) => (
            <motion.span
              key={`${t.r}-${t.c}`}
              initial={{ opacity: 1, scale: 1.02 }}
              {...play}
              transition={{
                duration: 0.55,
                delay: delay + t.w * spread,
                ease: EASE,
              }}
              className={tileClass(t.v)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
