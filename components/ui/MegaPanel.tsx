"use client";

/**
 * MegaPanel — reusable full-width dropdown overlay (desktop mega menu)
 * -------------------------------------------------------------------
 * The animated white panel that drops from under a bar (navbar, ribbon,
 * toolbar) with staggered column/content reveals, plus an optional dim
 * scrim behind it. Extracted from the navbar so any feature can mount one.
 *
 * Rendering model:
 *  - Controlled: the caller owns the trigger and passes `open` + `onClose`.
 *    Enter/exit animations (AnimatePresence) are handled internally — no
 *    conditional mounting needed on the caller side.
 *  - Positioning is the caller's concern: the panel wrapper receives
 *    `className` verbatim, so the caller decides how it attaches (e.g.
 *    `absolute inset-x-0 top-full` under a fixed header). The nearest
 *    positioned ancestor becomes the anchor.
 *  - Content: pass `columns` (title + labelled links), an optional
 *    `featured` banner (Riot-style: dark gradient, oversized title, image
 *    fading in through a smooth ink dissolve), and/or `children` for custom cells.
 *    Labels are pre-resolved strings, so i18n stays in the caller.
 *
 * Interaction contract (same as the navbar originally had):
 *  - `onClose` fires on scrim click and on any item/CTA click. Hover
 *    open/close logic stays with the caller (see navbar).
 *  - `onItemClick(href)` is an optional extra hook after a link is clicked.
 *
 * Accessibility: scrim is decorative (aria-hidden); links are plain focus
 * targets; prefers-reduced-motion collapses all movement to opacity.
 */

import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import { MosaicReveal } from "@/components/ui/MosaicReveal";
import type { ReactNode } from "react";

export type MegaPanelColumn = {
  title: string;
  items: { label: string; href: string }[];
};

export type MegaPanelFeatured = {
  kicker: string;
  title: string;
  description?: string;
  cta: string;
  href: string;
  /**
   * Optional artwork URL (remote host must be in next.config images
   * remotePatterns). Rendered full-bleed on the right, fading into the
   * dark gradient through a smooth ink dissolve (`.ink-fade-l`).
   */
  image?: string;
};

export interface MegaPanelProps {
  /** Whether the panel (and scrim) is shown. Animated in/out internally. */
  open: boolean;
  /** Called on scrim click and after any item/CTA link is clicked. */
  onClose?: () => void;
  /** Optional extra callback when a column item link is clicked. */
  onItemClick?: (href: string) => void;
  /** Data-driven link columns, revealed with a staggered cascade. */
  columns?: MegaPanelColumn[];
  /** Riot-style featured banner rendered as the last grid cell. */
  featured?: MegaPanelFeatured;
  /** Extra custom cells appended after `featured` in the grid. */
  children?: ReactNode;
  /** Classes for the positioned panel wrapper (placement is up to you). */
  className?: string;
  /** Classes for the inner content box (max-width, padding). */
  contentClassName?: string;
  /** Grid classes for the cell layout. Default adapts to content count. */
  gridClassName?: string;
  /** Render the dim click-away scrim behind the panel. Default true. */
  showScrim?: boolean;
  /** Classes for the scrim (offsets, z-index, visibility breakpoints). */
  scrimClassName?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const; // expo-out, matches Button/Navbar

// Static map: Tailwind cannot see dynamically built `grid-cols-${n}` classes.
const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
};

const DEFAULT_CONTENT = "mx-auto px-4 md:max-w-[96vw] md:px-8";

export function MegaPanel({
  open,
  onClose,
  onItemClick,
  columns = [],
  featured,
  children,
  className = "",
  contentClassName = DEFAULT_CONTENT,
  gridClassName,
  showScrim = true,
  scrimClassName = "z-40",
}: MegaPanelProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const cellCount = columns.length + (featured ? 1 : 0) + (children ? 1 : 0);
  const resolvedGrid =
    gridClassName ??
    `grid gap-12 py-10 ${GRID_COLS[Math.min(Math.max(cellCount, 1), 4)]}`;

  const handleItemClick = (href: string) => {
    onClose?.();
    onItemClick?.(href);
  };

  return (
    <>
      {/* Dim scrim — click-away surface behind the panel */}
      <AnimatePresence>
        {open && showScrim && (
          <motion.div
            key="mega-panel-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={onClose}
            className={`fixed inset-0 bg-ink/20 backdrop-blur-[2px] ${scrimClassName}`}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* The panel itself */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mega-panel"
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.99 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.995 }
            }
            transition={{ duration: 0.35, ease: EASE }}
            className={`overflow-hidden  border-ink/5 bg-white shadow-[0_24px_48px_-16px_rgba(24,24,24,0.18)] ${className}`}
          >
            <div className={contentClassName}>
              <div className={resolvedGrid}>
                {/* Link columns with staggered cascade */}
                {columns.map((column, colIdx) => (
                  <div key={column.title}>
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        ease: EASE,
                        delay: 0.05 + colIdx * 0.05,
                      }}
                      className="font-body text-xs font-medium uppercase tracking-widest text-ink/40"
                    >
                      {column.title}
                    </motion.p>

                    <ul className="mt-4 space-y-1">
                      {column.items.map((item, i) => (
                        <motion.li
                          key={item.href}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.35,
                            ease: EASE,
                            delay: 0.08 + (colIdx * 0.06 + i * 0.04),
                          }}
                        >
                          <Link
                            href={item.href}
                            onClick={() => handleItemClick(item.href)}
                            className="group flex items-center justify-between rounded-lg px-3 py-2 transition-colors hover:bg-primary-50"
                          >
                            <span className="font-body text-sm text-ink/80 transition-colors group-hover:text-primary">
                              {item.label}
                            </span>
                            <ArrowUpRight
                              size={14}
                              className="text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
                            />
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ))}

                {/* Featured CTA — Riot-style banner card */}
                {featured && (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: EASE, delay: 0.2 }}
                  >
                    <Link
                      href={featured.href}
                      onClick={() => handleItemClick(featured.href)}
                      className="group relative block min-h-[280px] overflow-hidden rounded-2xl bg-ink text-white transition-transform duration-300 hover:-translate-y-1"
                    >
                      {/* Artwork — full-bleed, melted into the dark side
                          through a torn-paper edge */}
                      {featured.image && (
                        <>
                          <MosaicReveal
                            trigger="mount"
                            cols={8}
                            rows={6}
                            delay={0.15}
                            className="absolute inset-0"
                          >
                            <Image
                              src={featured.image}
                              alt=""
                              fill
                              sizes="(min-width: 1280px) 420px, (min-width: 768px) 33vw, 100vw"
                              priority
                              className="object-cover object-center"
                            />
                          </MosaicReveal>
                          {/* Ink fade — smooth left-to-right dissolve, fully
                              opaque over the text side, clear over the image */}
                          <div
                            className="ink-fade-l absolute inset-y-0 left-0 w-[72%]"
                            aria-hidden="true"
                          />
                          {/* Gradient re-balance — keeps the text side dark
                              without flattening the artwork */}
                          <div
                            className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/35 to-transparent"
                            aria-hidden="true"
                          />
                        </>
                      )}

                      {/* Copy — stacked over the artwork (text side) */}
                      <div className="relative flex h-full min-h-[280px] flex-col justify-between p-8">
                        <p className="font-body max-w-[55%] text-xs font-medium uppercase tracking-widest text-white/60">
                          {featured.kicker}
                        </p>
                        <div>
                          <p className="font-heading max-w-[55%] text-4xl font-extrabold uppercase leading-[0.95] tracking-tight">
                            {featured.title}
                          </p>
                          {featured.description && (
                            <p className="font-body mt-3 max-w-[55%] text-sm leading-relaxed text-white/70">
                              {featured.description}
                            </p>
                          )}
                          <span className="font-body mt-6 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                            {featured.cta}
                            <ArrowUpRight
                              size={16}
                              strokeWidth={2.5}
                              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                )}

                {/* Escape hatch: any custom cells */}
                {children}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default MegaPanel;
