"use client";

import { Fragment, type ElementType } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * BlurReveal — word-by-word blur reveal (the "Linear look").
 * -----------------------------------------------------------------
 * The shadcn-ecosystem text effect (Spell UI BlurReveal, badtz-ui,
 * shadcn.io Blur Text): text is split into words, each word starts at
 * `opacity: 0 + filter: blur(Npx)` and resolves to focus when it
 * scrolls into view, staggered per word so a wave sweeps across the
 * text.
 *
 * - Single dependency: framer-motion (already in the project).
 * - Words render as `inline-block` spans with real space text nodes
 *   between them, so `text-align: justify` keeps working.
 * - `prefers-reduced-motion` → renders plain text, no animation.
 * - `viewport.once` → each word reveals only the first time.
 *
 * The component itself renders the wrapper element (`as`, default `p`),
 * so pass the paragraph/heading-line classes directly to `className`.
 * Use `as="span"` when nesting inside an existing heading element.
 *
 * Easing matches the rest of the project ([0.16, 1, 0.3, 1], see
 * components/ui/Buttom.tsx).
 */

const EASE = [0.16, 1, 0.3, 1] as const;

interface BlurRevealProps {
  /** Plain text — split on whitespace into individually revealed words. */
  children: string;
  /** Wrapper element rendered around the words. */
  as?: ElementType;
  /** Classes for the wrapper element (font, colour, alignment…). */
  className?: string;
  /** Seconds before the first word starts. */
  delay?: number;
  /** Seconds between consecutive words (wave speed). */
  stagger?: number;
  /** Seconds each word takes to un-blur. */
  duration?: number;
  /** How blurred each word starts, in px. */
  blur?: number;
}

export function BlurReveal({
  children,
  as: Tag = "p",
  className = "",
  delay = 0,
  stagger = 0.06,
  duration = 0.7,
  blur = 10,
}: BlurRevealProps) {
  const reduceMotion = useReducedMotion();
  const words = children.split(/\s+/).filter(Boolean);

  // Reduced motion: plain text, fully visible, no animation.
  if (reduceMotion) {
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <Tag className={className}>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <motion.span
            className="inline-block"
            initial={{ opacity: 0, filter: `blur(${blur}px)` }}
            whileInView={{ opacity: 1, filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-8% 0px" }}
            transition={{ duration, delay: delay + i * stagger, ease: EASE }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
