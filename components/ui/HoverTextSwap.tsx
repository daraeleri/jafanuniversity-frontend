"use client";

/**
 * HoverTextSwap — two-layer text swap with two animation variants
 * -------------------------------------------------------------
 * Faithful implementation of the state machine in the spec diagram:
 *
 *   Initial ──mouseenter──▶ TransitioningUp (CSS transition 0.3s) ──▶ Top
 *                           hidden at Y=-Height, Bottom visible at Y=0
 *   Hover   ──mouseleave──▶ TransitioningDown (same transition, reversed)
 *                           ──▶ back to Initial
 *
 * Both layers live in normal flow inside a container clipped to exactly
 * one line-height (overflow-hidden + h-[1lh]), so each layer measures one
 * line and `translateY(-100%)` always equals exactly one line of travel.
 * The container is shrink-to-fit, so its width = the wider of the two
 * texts — no clipping when the strings differ in length.
 *
 * The `variant` prop chooses how that translate is applied:
 *
 *   VARIATION 1 — variant="char" (default): per-letter staggered wave
 *     span.top / span.bottom each render one inline-block span PER character
 *     (A-B-O-U-T…). On hover EVERY character span gets `translateY(-100%)` —
 *     top chars exit upward out of the clip, bottom chars rise into place —
 *     with a staggered `transition-delay` of `index * stagger` ms
 *     (0/50/100/150/200… for the 5-char example). mouseleave flips back to
 *     `translateY(0)` with the identical stagger, so the reverse wave plays
 *     symmetrically.
 *
 *   VARIATION 2 — variant="word": the whole word slides as one unit
 *     No character splitting — each layer renders the text as a single
 *     span. On hover the WHOLE top word translates out and the WHOLE bottom
 *     word translates in, each as one piece, with the same duration + easing
 *     and no stagger (the `stagger` prop is ignored in this variant).
 *
 * Shared behavior: character/word-count agnostic; `white-space: pre` keeps
 * spaces intact and forbids wrapping (single-line by design); the bottom
 * layer is aria-hidden; focus entering the container (e.g. when wrapped in
 * a link) triggers the same swap as hover; and prefers-reduced-motion
 * disables the transition (instant swap).
 */

import {
  forwardRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type MouseEvent,
} from "react";
import { useReducedMotion } from "framer-motion";

export type HoverTextSwapVariant = "char" | "word";

export interface HoverTextSwapProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Resting text (top layer). */
  top: string;
  /** Text revealed on hover (bottom layer). */
  bottom: string;
  /**
   * Animation variant:
   * - "char" (default) — per-letter stagger wave.
   * - "word" — the whole word slides as a single unit, no letter split.
   */
  variant?: HoverTextSwapVariant;
  /** Transition duration for each animated unit in ms. Default 300 (0.3s per spec). */
  duration?: number;
  /**
   * Stagger step between characters in ms. Default 50 per spec.
   * Only used by the "char" variant — "word" moves as one piece and ignores it.
   */
  stagger?: number;
  /** CSS timing function for the transition. */
  easing?: string;
}

const DEFAULT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)"; // ease-out, matches the project's premium feel

/** Split into code points so emoji / surrogate pairs stay whole. */
const splitChars = (text: string) => Array.from(text);

export const HoverTextSwap = forwardRef<HTMLDivElement, HoverTextSwapProps>(
  function HoverTextSwap(
    {
      top,
      bottom,
      variant = "char",
      duration = 300,
      stagger = 50,
      easing = DEFAULT_EASING,
      className = "",
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    // The state machine's Initial ⇄ Hover states — mouseenter/mouseleave
    // triggers, exactly as drawn in the diagram.
    const [hovered, setHovered] = useState(false);
    const reduceMotion = useReducedMotion() ?? false;

    // Compose with any handlers the consumer passes, so wrapping or
    // extending the component doesn't silently break the swap.
    const handleEnter = (e: MouseEvent<HTMLDivElement>) => {
      setHovered(true);
      onMouseEnter?.(e);
    };
    const handleLeave = (e: MouseEvent<HTMLDivElement>) => {
      setHovered(false);
      onMouseLeave?.(e);
    };
    // Focus bubbles in React — a wrapping <a>/<button> activates the swap too.
    const handleFocus = (e: FocusEvent<HTMLDivElement>) => {
      setHovered(true);
      onFocus?.(e);
    };
    const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
      setHovered(false);
      onBlur?.(e);
    };

    const charStyle = (index: number): CSSProperties => ({
      transform: hovered ? "translateY(-100%)" : "translateY(0%)",
      transition: reduceMotion
        ? "none"
        : `transform ${duration}ms ${easing} ${index * stagger}ms`,
    });

    // VARIATION 2 ("word") — one transform for the entire layer: the whole
    // text slides as a single unit, same duration + easing, no stagger.
    const wordStyle: CSSProperties = {
      transform: hovered ? "translateY(-100%)" : "translateY(0%)",
      transition: reduceMotion ? "none" : `transform ${duration}ms ${easing}`,
    };

    const renderLayer = (text: string, layer: "top" | "bottom") => {
      const hidden = layer === "bottom" || undefined;

      // Variation 2 — no character splitting, the word moves as a whole.
      if (variant === "word") {
        return (
          <span className="block" aria-hidden={hidden} style={wordStyle}>
            {text}
          </span>
        );
      }

      // Variation 1 (default) — per-character stagger wave.
      return (
        <span className="block" aria-hidden={hidden}>
          {splitChars(text).map((char, i) => (
            <span key={`${layer}-${i}`} className="inline-block" style={charStyle(i)}>
              {char}
            </span>
          ))}
        </span>
      );
    };

    return (
      <div
        ref={ref}
        // overflow-hidden clips both layers to a single line; `1lh` keeps the
        // box height locked to the line-height even if the consumer overrides
        // `leading-*`, so translateY(-100%) always equals exactly one line.
        className={[
          "inline-block overflow-hidden whitespace-pre leading-[1.2] h-[1lh] select-none",
          className,
        ].join(" ")}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...rest}
      >
        {renderLayer(top, "top")}
        {/* bottom layer sits one line below in flow (Y=Height) until hovered */}
        {renderLayer(bottom, "bottom")}
      </div>
    );
  }
);
