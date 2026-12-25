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
 * Hover preview (Riot-style): hovering or focusing a column item swaps the
 * featured card to that item — kicker = its column title, title = its label,
 * CTA = `previewCta`, link = the item — and replays the mosaic dissolve on
 * the artwork. Leaving the columns restores the default featured content.
 * The close (X) button sits top-right, like Riot's sheet.
 *
 * Accessibility: scrim is decorative (aria-hidden); links are plain focus
 * targets; prefers-reduced-motion collapses all movement to opacity.
 */

import Link from "next/link";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";

import { MosaicReveal } from "@/components/ui/MosaicReveal";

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
  /** Called on scrim click, close button and after any link is clicked. */
  onClose?: () => void;
  /** Optional extra callback when a column item link is clicked. */
  onItemClick?: (href: string) => void;
  /** Data-driven link columns, revealed with a staggered cascade. */
  columns?: MegaPanelColumn[];
  /** Featured banner rendered as the last grid cell. */
  featured?: MegaPanelFeatured;
  /** CTA label shown on the featured card while previewing a hovered item. */
  previewCta?: string;
  /** Accessible label for the close button. */
  closeLabel?: string;
  /** Extra custom cells appended after `featured` in the grid. */
  children?: ReactNode;
  /** Classes for the positioned panel wrapper (placement is up to you). */
  className?: string;
  /** Classes for the inner content box (max-width, padding). */
  contentClassName?: string;
  /** Render the dim click-away scrim behind the panel. Default true. */
  showScrim?: boolean;
  /** Classes for the scrim (offsets, z-index, visibility breakpoints). */
  scrimClassName?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const; // expo-out, matches Button/Navbar

const DEFAULT_CONTENT = "mx-auto px-4 md:max-w-[96vw] md:px-8";

type Preview = { kicker: string; title: string; href: string };

/* Body is its own component so the hover-preview state resets every time
   the panel closes (it only exists while the panel is mounted). */
function PanelBody({
  columns,
  featured,
  previewCta,
  closeLabel,
  contentClassName,
  onClose,
  handleItemClick,
  reduceMotion,
  children,
}: {
  columns: MegaPanelColumn[];
  featured?: MegaPanelFeatured;
  previewCta: string;
  closeLabel: string;
  contentClassName: string;
  onClose?: () => void;
  handleItemClick: (href: string) => void;
  reduceMotion: boolean;
  children?: ReactNode;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);

  const card = preview
    ? {
        kicker: preview.kicker,
        title: preview.title,
        description: undefined,
        cta: previewCta,
        href: preview.href,
      }
    : featured;

  const template = `${columns
    .map(() => "minmax(0,1fr)")
    .join(" ")}${featured ? " minmax(0,1.8fr)" : ""}`;

  return (
    <div className={`relative ${contentClassName}`}>
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center border border-ink/15 text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-white focus-visible:border-ink focus-visible:bg-ink focus-visible:text-white focus-visible:outline-none md:right-8"
      >
        <X size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <div
        className="grid gap-x-10 gap-y-8 pt-16 pb-10"
        style={{ gridTemplateColumns: template }}
        onMouseLeave={() => setPreview(null)}
      >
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
              className="font-body bg-ink/4 px-3 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-ink"
            >
              {column.title}
            </motion.p>

            <ul className="mt-2">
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
                    onMouseEnter={() =>
                      setPreview({
                        kicker: column.title,
                        title: item.label,
                        href: item.href,
                      })
                    }
                    onFocus={() =>
                      setPreview({
                        kicker: column.title,
                        title: item.label,
                        href: item.href,
                      })
                    }
                    className="group relative flex items-center justify-between gap-3 overflow-hidden px-3 py-3 focus-visible:outline-none"
                  >
                    {/* Hover bar slides in from the left */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 origin-left scale-x-0 bg-primary-50 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                    <span className="relative flex items-baseline gap-3">
                      <span className="font-body w-5 text-[10px] font-medium tabular-nums tracking-wider text-ink/30 transition-colors group-hover:text-primary group-focus-visible:text-primary">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-body text-sm text-ink/80 transition-colors group-hover:text-primary group-focus-visible:text-primary">
                        {item.label}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="relative text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  </Link>
                </motion.li>
              ))}
            </ul>
          </div>
        ))}

        {/* Featured card — swaps to the hovered item */}
        {featured && card && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: 0.2 }}
          >
            <Link
              href={card.href}
              onClick={() => handleItemClick(card.href)}
              className="group relative block min-h-[320px] overflow-hidden rounded-2xl bg-ink text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {featured.image && (
                <>
                  {/* Re-keyed per hovered item: the mosaic replays, so the
                      artwork "re-assembles" tile by tile on every change. */}
                  <MosaicReveal
                    key={preview ? preview.href : "default"}
                    trigger="mount"
                    cols={8}
                    rows={5}
                    delay={preview ? 0 : 0.15}
                    spread={preview ? 0.35 : 0.6}
                    className="absolute inset-0"
                  >
                    <Image
                      src={featured.image}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 640px, (min-width: 768px) 50vw, 100vw"
                      priority
                      className="object-cover object-center transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                    />
                  </MosaicReveal>
                  <div
                    className="ink-fade-l absolute inset-y-0 left-0 w-[72%]"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute inset-0 bg-linear-to-r from-ink/95 via-ink/35 to-transparent"
                    aria-hidden="true"
                  />
                </>
              )}

              <div className="relative flex h-full min-h-[320px] flex-col justify-between p-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={preview ? preview.href : "default"}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="flex h-full min-h-[256px] flex-col justify-between"
                  >
                    <p className="font-body max-w-[55%] text-xs font-medium uppercase tracking-widest text-white/60">
                      {card.kicker}
                    </p>
                    <div>
                      <p className="font-heading max-w-[55%] text-4xl font-extrabold uppercase leading-[0.95] tracking-tight xl:text-5xl">
                        {card.title}
                      </p>
                      {card.description && (
                        <p className="font-body mt-3 max-w-[50%] text-sm leading-relaxed text-white/70">
                          {card.description}
                        </p>
                      )}
                      <span className="font-body mt-6 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                        {card.cta}
                        <ArrowUpRight
                          size={16}
                          strokeWidth={2.5}
                          className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Link>
          </motion.div>
        )}

        {children}
      </div>
    </div>
  );
}

export function MegaPanel({
  open,
  onClose,
  onItemClick,
  columns = [],
  featured,
  previewCta = "Explore",
  closeLabel = "Close menu",
  children,
  className = "",
  contentClassName = DEFAULT_CONTENT,
  showScrim = true,
  scrimClassName = "z-40",
}: MegaPanelProps) {
  const reduceMotion = useReducedMotion() ?? false;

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
            className={`fixed inset-0 bg-ink/30 backdrop-blur-[3px] ${scrimClassName}`}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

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
            className={`overflow-hidden bg-white shadow-[0_24px_48px_-16px_rgba(24,24,24,0.18)] ${className}`}
          >
            <PanelBody
              columns={columns}
              featured={featured}
              previewCta={previewCta}
              closeLabel={closeLabel}
              contentClassName={contentClassName}
              onClose={onClose}
              handleItemClick={handleItemClick}
              reduceMotion={reduceMotion}
            >
              {children}
            </PanelBody>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default MegaPanel;
