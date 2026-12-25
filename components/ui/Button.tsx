"use client";

/**
 * Button — icon-absorb / fill-reveal micro-interaction system
 * -------------------------------------------------------------
 * How it works (same trick for every variant/size/icon position):
 *
 * A single circular "shape" element sits behind the label, pinned to a
 * FIXED position (either hugging the icon slot, or centered as a small
 * dot when there's no icon). It never moves — it only SCALES, via a
 * transform (GPU-cheap, no layout thrash). The button's outer container
 * clips it with `overflow-hidden` + its own border-radius, so scaling the
 * circle up makes it "flood" the whole pill/rounded-rect shape, and
 * scaling it back down makes it "retreat" to just the icon/dot.
 *
 *   solid   → rest = flooded (looks fully filled) · hover = retreats
 *   outline → rest = retreated (just a bordered pill + icon dot) · hover = floods
 *
 * That inversion is the "depends on outline or not" behaviour you asked
 * for — solid and outline are literally the same mechanism, played in
 * reverse. Buttons without an icon get the same treatment, just with a
 * small centered dot standing in for the icon.
 *
 * To add a new micro-interaction later: keep this component's shell
 * (border, radius, overflow-hidden, label) and swap out how `expanded`
 * is computed and/or how the shape is positioned — everything else
 * (sizing, radius, icon slot math) is reusable as-is.
 */

import Link from "next/link";
import {
  forwardRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ElementType,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "framer-motion";

// Motion-wrapped targets, created once at module scope (never in render).
const MotionLink = motion.create(Link);
const MotionAnchor = motion.a;
const MotionButton = motion.button;

/** In-app route → next/link (prefetch + client nav); anything else → <a>. */
const isInternal = (href: string) =>
  href.startsWith("/") && !href.startsWith("//");
 
export type ButtonVariant = "solid" | "outline";
export type ButtonRadius = "full" | "lg";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonTone = "ink" | "primary" | "white";
export type IconPosition = "left" | "right";
 
interface SizeConfig {
  height: number;
  fontSize: string;
  iconBox: number;
  paddingX: number;
  gap: number;
  cornerRadius: number;
  dotSize: number;
}
 
const SIZES: Record<ButtonSize, SizeConfig> = {
  sm: { height: 40, fontSize: "0.875rem", iconBox: 30, paddingX: 20, gap: 8, cornerRadius: 12, dotSize: 8 },
  md: { height: 48, fontSize: "0.9375rem", iconBox: 36, paddingX: 24, gap: 10, cornerRadius: 14, dotSize: 10 },
  lg: { height: 56, fontSize: "1rem", iconBox: 40, paddingX: 28, gap: 12, cornerRadius: 16, dotSize: 12 },
};
 
// How far the shape scales up to guarantee full coverage of the button,
// however long the label is. Generous on purpose — it's clipped by
// overflow-hidden either way, so "too big" costs nothing visually.
const EXPAND_SCALE_ICON = 20;
const EXPAND_SCALE_DOT = 60;
 
const TONE_VAR: Record<ButtonTone, string> = {
  ink: "var(--color-ink)",
  primary: "var(--color-primary)",
  white: "var(--color-white)",
};

// Label colour while the shape floods the button: white on every tone —
// except white itself, where white-on-white would vanish → ink instead.
const floodedColor = (tone: ButtonTone) =>
  tone === "white" ? "var(--color-ink)" : "var(--color-white)";
 
// Retreating to the icon/dot: quick, decisive.
const CONTRACT_DURATION = 0.4;
const EASE_CONTRACT = [0.65, 0, 0.35, 1] as const;
 
// Flooding the whole button: needs more time to read at the same speed.
const EXPAND_DURATION = 0.75;
const EASE_EXPAND = [0.22, 1, 0.36, 1] as const;
 
const LABEL_DURATION = 0.35;
const EASE_LABEL = [0.16, 1, 0.3, 1] as const;
 
type CommonProps = {
  variant?: ButtonVariant;
  radius?: ButtonRadius;
  size?: ButtonSize;
  tone?: ButtonTone;
  icon?: ReactNode;
  iconPosition?: IconPosition;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
};
 
export type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> &
  Partial<Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel">>;
 
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  function Button(
    {
      variant = "solid",
      radius = "full",
      size = "md",
      tone = "ink",
      icon,
      iconPosition = "right",
      fullWidth = false,
      className = "",
      children,
      href,
      onPointerEnter,
      onPointerLeave,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    // `hovered` = "the effect is active". Driven by mouse/pen hover AND by
    // keyboard focus, so keyboard users get the same micro-interaction.
    // Touch is ignored (no sticky hover after a tap).
    const [hovered, setHovered] = useState(false);
    const reduceMotion = useReducedMotion() ?? false;
    const disabled = Boolean((rest as { disabled?: boolean }).disabled);
    const cfg = SIZES[size];
    const hasIcon = Boolean(icon);
    const toneColor = TONE_VAR[tone];
    const cornerRadius = radius === "full" ? 999 : cfg.cornerRadius;
 
    // solid starts "flooded"; outline starts "retreated" — hover flips both.
    const expanded = variant === "solid" ? !hovered : hovered;
 
    const inset = (cfg.height - cfg.iconBox) / 2;
    const shapeSize = hasIcon ? cfg.iconBox : cfg.dotSize;
    const expandScale = hasIcon ? EXPAND_SCALE_ICON : EXPAND_SCALE_DOT;
    const restScale = hasIcon ? 1 : 0;
 
    // The icon always sits on a tone-coloured shape (flooded or dot),
    // so it needs the same inversion as the flooded label on white.
    const iconColor =
      tone === "white" ? "var(--color-ink)" : "var(--color-white)";

    const shapeDuration = reduceMotion
      ? 0
      : expanded
        ? EXPAND_DURATION
        : CONTRACT_DURATION;
    const shapeEase = expanded ? EASE_EXPAND : EASE_CONTRACT;
 
    const sidePad = hasIcon ? inset + cfg.iconBox + cfg.gap : cfg.paddingX;
    const paddingLeft = hasIcon && iconPosition === "left" ? sidePad : cfg.paddingX;
    const paddingRight = hasIcon && iconPosition === "right" ? sidePad : cfg.paddingX;
 
    const shapeStyle: Record<string, string | number> = hasIcon
      ? {
          position: "absolute",
          top: inset,
          [iconPosition]: inset,
          width: shapeSize,
          height: shapeSize,
          borderRadius: 999,
          background: toneColor,
        }
      : {
          position: "absolute",
          top: "50%",
          left: "50%",
          width: shapeSize,
          height: shapeSize,
          borderRadius: 999,
          background: toneColor,
          x: "-50%",
          y: "-50%",
        };
 
    const iconSlotStyle: Record<string, string | number> = {
      position: "absolute",
      top: inset,
      [iconPosition]: inset,
      width: cfg.iconBox,
      height: cfg.iconBox,
    };
 
    const Comp: ElementType = href
      ? isInternal(href)
        ? MotionLink
        : MotionAnchor
      : MotionButton;

    const handlePointerEnter = (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "touch" && !disabled) setHovered(true);
      onPointerEnter?.(e as never);
    };
    const handlePointerLeave = (e: PointerEvent<HTMLElement>) => {
      setHovered(false);
      onPointerLeave?.(e as never);
    };
    const handleFocus = (e: FocusEvent<HTMLElement>) => {
      // Only keyboard focus — a mouse click must not latch the effect.
      if (e.currentTarget.matches(":focus-visible")) setHovered(true);
      onFocus?.(e as never);
    };
    const handleBlur = (e: FocusEvent<HTMLElement>) => {
      setHovered(false);
      onBlur?.(e as never);
    };
 
    return (
      <Comp
        ref={ref}
        href={href}
        {...rest}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        whileTap={reduceMotion || disabled ? undefined : { scale: 0.97 }}
        className={[
          "relative inline-flex items-center justify-center overflow-hidden select-none",
          "font-body font-medium outline-none",
          // Focus ring sits OUTSIDE the clipped shell via box-shadow offset.
          "focus-visible:shadow-[0_0_0_2px_var(--color-white),0_0_0_4px_var(--color-primary)]",
          disabled ? "pointer-events-none opacity-40" : "cursor-pointer",
          fullWidth ? "w-full" : "w-auto",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          height: cfg.height,
          borderRadius: cornerRadius,
          paddingLeft,
          paddingRight,
          border: `1.5px solid ${toneColor}`,
          fontSize: cfg.fontSize,
        }}
      >
        {/* the shape: fixed position, only ever animates scale */}
        <motion.span
          aria-hidden
          className="pointer-events-none"
          style={shapeStyle}
          animate={{ scale: expanded ? expandScale : restScale }}
          transition={{ duration: shapeDuration, ease: shapeEase }}
        />
 
        {/* label */}
        <motion.span
          className="relative z-10 whitespace-nowrap"
          animate={{ color: expanded ? floodedColor(tone) : toneColor }}
          transition={{
            duration: reduceMotion ? 0 : LABEL_DURATION,
            ease: EASE_LABEL,
          }}
        >
          {children}
        </motion.span>
 
        {/* icon — always sits on the shape, so it's always white */}
        {hasIcon && (
          <span
            className="relative z-10 flex items-center justify-center"
            style={{ ...iconSlotStyle, color: iconColor }}
          >
            {icon}
          </span>
        )}
      </Comp>
    );
  }
);
 
Button.displayName = "Button";
 