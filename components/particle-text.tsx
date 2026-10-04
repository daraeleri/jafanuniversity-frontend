"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface ParticleTextProps {
  text: string;
  color?: string;
}

interface Particle {
  x: number;
  y: number;
  /** Home position (a point on a letter) */
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  r: number;
  bucket: number;
  /** Spring stiffness pulling the particle home */
  k: number;
  /** Velocity damping per frame (closer to 1 = floatier) */
  damp: number;
  /** How strongly this particle reacts to the cursor */
  push: number;
  /** Delay before the intro animation starts for this particle (ms) */
  delay: number;
}

const TAU = Math.PI * 2;
const ALPHAS = [0.55, 0.75, 0.95];
const REPULSE_RADIUS = 90;
const REPULSE_STRENGTH = 2.4;
const INTRO_MAX_DELAY = 700;
const SETTLE_DISTANCE = 0.25;
const SETTLE_SPEED = 0.05;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function createParticle(
  width: number,
  height: number,
  tx: number,
  ty: number
): Particle {
  return {
    // Start scattered anywhere in the container
    x: rand(0, width),
    y: rand(0, height),
    tx,
    ty,
    vx: 0,
    vy: 0,
    r: rand(0.9, 1.7),
    bucket: Math.floor(Math.random() * ALPHAS.length),
    k: rand(0.012, 0.03),
    damp: rand(0.84, 0.9),
    push: rand(0.6, 1.4),
    delay: rand(0, INTRO_MAX_DELAY),
  };
}

export default function ParticleText({
  text,
  color = "#1e1e37",
}: ParticleTextProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [fontFamily, setFontFamily] = useState("sans-serif");
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Kept in refs so particles survive re-sampling (resize / text change):
  // they glide to their new home instead of restarting from scratch.
  const particlesRef = useRef<Particle[]>([]);
  const introStartRef = useRef<number | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const el = document.querySelector(".font-heading");
    
    if (el) {
      const computed = window.getComputedStyle(el).fontFamily;
      if (computed) setFontFamily(computed);
    }
  }, []);

  const displayText = useMemo(() => {
    if (isMobile) {
      const words = text.split(" ");
      const mid = Math.ceil(words.length / 2);
      return words.slice(0, mid).join(" ") + "\n" + words.slice(mid).join(" ");
    }
    return text;
  }, [text, isMobile]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const particles = particlesRef.current;

    let cancelled = false;
    let visible = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const mouse = { x: 0, y: 0, active: false };

    // ---------- drawing ----------
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      for (let b = 0; b < ALPHAS.length; b++) {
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
      // Normalise to 60fps so speed is the same on 120Hz screens
      const dt = Math.min((now - last) / 16.667, 2);
      last = now;

      if (introStartRef.current === null && particles.length > 0) {
        introStartRef.current = now;
      }
      const elapsed =
        introStartRef.current === null ? 0 : now - introStartRef.current;

      let moving = false;
      const r2 = REPULSE_RADIUS * REPULSE_RADIUS;

      for (const p of particles) {
        if (elapsed < p.delay) {
          moving = true; // waiting for its turn in the intro
          continue;
        }

        // Spring toward home
        p.vx += (p.tx - p.x) * p.k * dt;
        p.vy += (p.ty - p.y) * p.k * dt;

        // Cursor repulsion
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const d = Math.sqrt(d2) || 0.001;
            const f = 1 - d / REPULSE_RADIUS;
            const force = f * f * REPULSE_STRENGTH * p.push * dt;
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
          Math.abs(p.tx - p.x) < SETTLE_DISTANCE &&
          Math.abs(p.ty - p.y) < SETTLE_DISTANCE &&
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

      // Stop the loop when everything is at rest (saves battery)
      if (moving || mouse.active) {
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
      // Wait for the web font, otherwise the canvas draws a fallback font
      try {
        await document.fonts.load(`900 32px ${fontFamily}`);
        await document.fonts.ready;
      } catch {
        // ignore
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

      const targetWidth = w * 0.92;
      let fontSize: number;
      if (isMobile) {
        const longestLine = Math.max(
          ...displayText.split("\n").map((l) => l.length),
          1
        );
        fontSize = Math.min(
          Math.floor(targetWidth / (longestLine * 0.6)),
          Math.floor(h * 0.4)
        );
      } else {
        fontSize = Math.min(
          Math.floor(targetWidth / (Math.max(text.length, 1) * 0.58)),
          Math.floor(h * 0.85)
        );
      }
      fontSize = Math.max(fontSize, 14);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.font = `900 ${fontSize}px ${fontFamily}`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#000";

      const lines = displayText.split("\n");
      const lineHeight = fontSize * 1.1;
      const startY = (h - lines.length * lineHeight) / 2 + lineHeight / 2;
      lines.forEach((line, i) => {
        offCtx.fillText(line, w / 2, startY + i * lineHeight);
      });

      const { data } = offCtx.getImageData(0, 0, w, h);
      const gap = w < 480 ? 4 : w < 768 ? 5 : 6;
      const targets: { x: number; y: number }[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          if (data[(y * w + x) * 4 + 3] > 100) targets.push({ x, y });
        }
      }

      // Re-use existing particles; add new (scattered) ones or drop extras
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (particles[i]) {
          particles[i].tx = t.x;
          particles[i].ty = t.y;
        } else {
          particles.push(createParticle(w, h, t.x, t.y));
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
      const near =
        mouse.x > -REPULSE_RADIUS &&
        mouse.x < rect.width + REPULSE_RADIUS &&
        mouse.y > -REPULSE_RADIUS &&
        mouse.y < rect.height + REPULSE_RADIUS;
      mouse.active = near;
      if (near) wake();
    };
    const onPointerEnd = (e: PointerEvent) => {
      // A finger lifting means "no cursor"; a mouse button release does not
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

    // Play the intro when the text scrolls into view (it may be in a footer)
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) wake();
      },
      { threshold: 0.15 }
    );
    io.observe(container);

    // Re-sample when the container size changes (debounced)
    let firstResizeCallback = true;
    const ro = new ResizeObserver(() => {
      if (firstResizeCallback) {
        firstResizeCallback = false;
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
  }, [displayText, fontFamily, isMobile, text, color]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={text}
      className="relative h-[120px] w-full md:h-[180px]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
    </div>
  );
}