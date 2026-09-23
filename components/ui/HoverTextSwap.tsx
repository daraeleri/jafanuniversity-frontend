"use client";

/**
 * HoverTextSwap — two-layer staggered text swap
 * -------------------------------------------------------------
 * Faithful implementation of the state machine in the spec diagram:
 *
 *   Initial ──mouseenter──▶ TransitioningUp (CSS transition 0.3s, staggered
 *                           per character) ──▶ Top hidden at Y=-Height,
 *                           Bottom visible at Y=0
 *   Hover   ──mouseleave──▶ TransitioningDown (same transition, same
 *                           stagger, reversed) ──▶ back to Initial
 *
 * HTML structure (mirrors the diagram):
 *   div.container (overflow: hidden, height = one line)
 *     span.top    → char spans (A-B-O-U-T…)
 *     span.bottom → char spans (A-B-O-U-T…)  [aria-hidden duplicate]
 *
 * Both layers live in normal flow inside a container clipped to exactly
 * one line-height, so the bottom layer naturally starts at Y=Height.
 * On hover EVERY character span gets `translateY(-100%)` — top chars exit
 * upward out of the clip, bottom chars rise into place — with a staggered
 * `transition-delay` of `index * stagger` ms (0/50/100/150/200… for the
 * 5-char example). mouseleave flips the transform back to `translateY(0)`
 * with the identical stagger, so the reverse wave plays symmetrically.
 *
 * Character-count agnostic: delays derive from the char index, never
 * hard-coded. `white-space: pre` keeps single-space characters intact and
 * forbids wrapping (the effect is single-line by design). The container is
 * shrink-to-fit, so its width = the wider of the two texts — no clipping
 * when the strings differ in length.
 *
 * Accessibility: the bottom layer is aria-hidden, focus entering the
 * container (e.g. when wrapped in a link) triggers the same swap as hover,
 * and prefers-reduced-motion disables the transition (instant swap).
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

export interface HoverTextSwapProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Resting text (top layer). */
  top: string;
  /** Text revealed on hover (bottom layer). */
  bottom: string;
  /** Per-character transition duration in ms. Default 300 (0.3s per spec). */
  duration?: number;
  /** Stagger step between characters in ms. Default 50 per spec. */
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

    const renderLayer = (text: string, layer: "top" | "bottom") => (
      <span className="block" aria-hidden={layer === "bottom" || undefined}>
        {splitChars(text).map((char, i) => (
          <span key={`${layer}-${i}`} className="inline-block" style={charStyle(i)}>
            {char}
          </span>
        ))}
      </span>
    );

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
