"use client";

import { useEffect, useRef } from "react";

/**
 * ParticleText — interactive dotted wordmark
 * -----------------------------------------------------------------
 * Samples `text` into home positions, scatters particles, and springs
 * them home in a left→right wave when the wordmark scrolls into view.
 * The cursor / a finger pushes particles away; they glide back.
 *
 * Responsive: the box is aspect-ratio driven (wide strip ≥ sm, a
 * two-line block below), the font is fitted to the box by MEASURING
 * the text, and particle density follows the box width — so phones get
 * a fine dot grid instead of a smeared one, with a hard particle cap.
 *
 * Perf: one canvas, batched fills per colour bucket, DPR ≤ 2, the loop
 * sleeps when everything is at rest or off-screen, and wakes on
 * intersection / pointer.
 */

interface ParticleTextProps {
  text: string;
  /** Base dot colour. */
  color?: string;
  /** Accent dot colour (a small share of particles). */
  accent?: string;
  /** Fraction of particles drawn in `accent` (0–1). */
  accentShare?: number;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  r: number;
  /** 0–2 = base colour alpha tiers, 3 = accent. */
  bucket: number;
  k: number;
  damp: number;
  push: number;
  delay: number;
}

const TAU = Math.PI * 2;
const ALPHAS = [0.5, 0.75, 1, 1];
const WAVE_MS = 700; // left→right intro sweep
const JITTER_MS = 220;
const SETTLE_DIST = 0.25;
const SETTLE_SPEED = 0.05;
const MAX_PARTICLES = 7000;
const POINTER_IDLE_MS = 1200;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export default function ParticleText({
  text,
  color = "#181818",
  accent = "#0C18CC",
  accentShare = 0.1,
  className = "",
}: ParticleTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Survive re-sampling: on resize particles glide to new homes.
  const particlesRef = useRef<Particle[]>([]);
  const introStartRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const particles = particlesRef.current;

    let cancelled = false;
    let visible = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let repulse = 90;
    let strength = 2.4;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const mouse = { x: 0, y: 0, active: false, at: 0 };

    // ---------- drawing ----------
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (let b = 0; b < ALPHAS.length; b++) {
        ctx.fillStyle = b === 3 ? accent : color;
        ctx.globalAlpha = ALPHAS[b];
        ctx.beginPath();
        for (const p of particles) {
          if (p.bucket !== b) continue;
          ctx.moveTo(p.x + p.r, p.y);
          ctx.arc(p.x, p.y, p.r, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // ---------- animation loop ----------
    const frame = (now: number) => {
      raf = 0;
      if (cancelled || !visible) {
        running = false;
        return;
      }
      const dt = Math.min((now - last) / 16.667, 2); // 60fps-normalised
      last = now;

      if (introStartRef.current === null && particles.length > 0) {
        introStartRef.current = now;
      }
      const elapsed =
        introStartRef.current === null ? 0 : now - introStartRef.current;

      // A pointer that stopped moving no longer pushes (and lets us sleep).
      const pointer = mouse.active && now - mouse.at < POINTER_IDLE_MS;
      const r2 = repulse * repulse;
      let moving = false;

      for (const p of particles) {
        if (elapsed < p.delay) {
          moving = true;
          continue;
        }

        p.vx += (p.tx - p.x) * p.k * dt;
        p.vy += (p.ty - p.y) * p.k * dt;

        if (pointer) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const d = Math.sqrt(d2) || 0.001;
            const f = 1 - d / repulse;
            const force = f * f * strength * p.push * dt;
            p.vx += (dx / d) * force;
            p.vy += (dy / d) * force;
          }
        }

        const damping = Math.pow(p.damp, dt);
        p.vx *= damping;
        p.vy *= damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const settled =
          Math.abs(p.tx - p.x) < SETTLE_DIST &&
          Math.abs(p.ty - p.y) < SETTLE_DIST &&
          Math.abs(p.vx) < SETTLE_SPEED &&
          Math.abs(p.vy) < SETTLE_SPEED;
        if (settled) {
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
        } else {
          moving = true;
        }
      }

      draw();

      if (moving || pointer) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (running || cancelled || !visible) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    // ---------- sample the text into home positions ----------
    const sample = async () => {
      // Use the font the container actually resolves (font-heading), and
      // wait for it — otherwise the canvas samples a fallback face.
      const family = getComputedStyle(container).fontFamily || "sans-serif";
      try {
        await document.fonts.load(`500 64px ${family}`, text);
        await document.fonts.ready;
      } catch {
        /* ignore — fall back to whatever is loaded */
      }
      if (cancelled) return;

      const rect = container.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w < 1 || h < 1 || !text) return;

      width = w;
      height = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Two stacked lines on narrow boxes, one line otherwise.
      const words = text.split(" ");
      const mid = Math.ceil(words.length / 2);
      const lines =
        w < 640 && words.length > 1
          ? [words.slice(0, mid).join(" "), words.slice(mid).join(" ")]
          : [text];

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;

      // Fit by measuring: width of the widest line vs. height of the stack.
      const REF = 100;
      o.font = `500 ${REF}px ${family}`;
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      const m = o.measureText("H");
      const capH = m.actualBoundingBoxAscent || REF * 0.72;
      const LEAD = 1.18; // line pitch as a multiple of cap height
      const stackH = capH * (1 + (lines.length - 1) * LEAD);
      const fontSize = Math.max(
        10,
        Math.min((w * 0.94 * REF) / widest, (h * 0.86 * REF) / stackH),
      );
      const cap = (capH * fontSize) / REF;

      o.font = `500 ${fontSize}px ${family}`;
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      o.fillStyle = "#000";
      o.strokeStyle = "#000";
      o.lineJoin = "round";
      o.lineWidth = fontSize * 0.1; // Medium is the heaviest face loaded — thicken it
      const pitch = cap * LEAD;
      const top = (h - (cap + (lines.length - 1) * pitch)) / 2 + cap;
      lines.forEach((line, i) => {
        const y = top + i * pitch;
        o.fillText(line, w / 2, y);
        o.strokeText(line, w / 2, y);
      });

      // Density follows width (fine dots on phones), with a hard cap.
      let gap = clamp(Math.round(w / 230), 3, 7);
      const { data } = o.getImageData(0, 0, w, h);
      let targets: { x: number; y: number }[] = [];
      const collect = () => {
        targets = [];
        for (let y = 0; y < h; y += gap) {
          for (let x = 0; x < w; x += gap) {
            if (data[(y * w + x) * 4 + 3] > 110) targets.push({ x, y });
          }
        }
      };
      collect();
      while (targets.length > MAX_PARTICLES && gap < 12) {
        gap += 1;
        collect();
      }

      const radius = gap * 0.3;
      repulse = clamp(w * 0.07, 56, 120);
      strength = 2.4;

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const delay = (t.x / w) * WAVE_MS + rand(0, JITTER_MS);
        if (particles[i]) {
          const p = particles[i];
          p.tx = t.x;
          p.ty = t.y;
          p.r = radius * rand(0.8, 1.25);
        } else {
          particles.push({
            x: rand(0, w),
            y: rand(-h * 0.5, h * 1.5),
            tx: t.x,
            ty: t.y,
            vx: 0,
            vy: 0,
            r: radius * rand(0.8, 1.25),
            bucket:
              Math.random() < accentShare ? 3 : Math.floor(Math.random() * 3),
            k: rand(0.014, 0.032),
            damp: rand(0.84, 0.9),
            push: rand(0.6, 1.4),
            delay,
          });
        }
      }
      particles.length = targets.length;

      if (reduceMotion) {
        for (const p of particles) {
          p.x = p.tx;
          p.y = p.ty;
        }
        draw();
      } else {
        wake();
      }
    };

    // ---------- pointer (mouse + touch) ----------
    const onPointer = (e: PointerEvent) => {
      if (reduceMotion) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.at = performance.now();
      mouse.active =
        mouse.x > -repulse &&
        mouse.x < rect.width + repulse &&
        mouse.y > -repulse &&
        mouse.y < rect.height + repulse;
      if (mouse.active) wake();
    };
    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") mouse.active = false;
    };
    const onLeave = () => {
      mouse.active = false;
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointerup", onPointerEnd, { passive: true });
    window.addEventListener("pointercancel", onPointerEnd, { passive: true });
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);

    // Play the intro when the wordmark scrolls into view.
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) wake();
      },
      { threshold: 0.15 },
    );
    io.observe(container);

    // Re-sample when the box size changes (debounced).
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sample, 150);
    });
    ro.observe(container);

    sample();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("blur", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [text, color, accent, accentShare]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={text}
      className={`font-heading relative w-full aspect-5/2 sm:aspect-[9/1] ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block h-full w-full"
      />
    </div>
  );
}
