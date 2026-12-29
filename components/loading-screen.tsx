"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Full-page intro that plays on a hard load / refresh:
 *
 *   1. particles are scattered all over the screen
 *   2. they gather into the world map (sampled from /world.svg)
 *   3. they scatter again
 *   4. they form "JAFAN UNIVERSITY" (same dotted style as the footer)
 *   5. a circular hole opens in the centre and grows until the whole
 *      loading page — including the JAFAN particles — is gone and the
 *      real page is showing underneath.
 *
 * The physics / drawing mirror components/particle-text.tsx so the
 * particles look identical to the footer effect.
 */

const INK = "#181818";
const DOT = "#a3a3a3"; // particle colour (gray on the ink background)
const TEXT = "JAFANAWE UNIVERSITY";

// Natural size of public/world.svg (no viewBox, width/height only)
const SVG_W = 1009.6727;
const SVG_H = 665.96301;
const MAP_ASPECT = SVG_W / SVG_H;

// Timeline in ms, relative to the moment sampling finished.
const GATHER_MS = 1600; // time particles need to form a shape
const WORLD_HOLD = 1800; // pause: the world map stays up before scattering
const FLIGHT_MS = 800; // scatter travel time
const TEXT_GATHER_MS = 1500; // time particles need to form the JAFAN text
const TEXT_HOLD = 1200; // pause: the JAFAN text stays up before the hole opens

const T_WORLD = 400; // gather into the world map
const T_SCATTER = T_WORLD + GATHER_MS + WORLD_HOLD; // scatter 3s after the map formed
const T_TEXT = T_SCATTER + FLIGHT_MS; // gather into the JAFAN text
const T_REVEAL = T_TEXT + TEXT_GATHER_MS + TEXT_HOLD; // hole opens 2s after the text formed
const REVEAL_DUR = 1400; // hole growth duration
const REDUCED_HOLD = 900; // (prefers-reduced-motion) time text stays up
const REDUCED_REVEAL = 500;

const ALPHAS = [0.5, 0.72, 0.95];
const TAU = Math.PI * 2;
const SETTLE_DISTANCE = 0.3;
const SETTLE_SPEED = 0.05;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface Particle {
  x: number;
  y: number;
  /** Home position for the current phase */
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
  /** 0..1 — eases to 0 while the particle has no target (fade-out) */
  vis: number;
  want: boolean;
  /** Quantised vis, so drawing stays batched: 0 = skip, 1..3 = alpha tier */
  mb: number;
}

function createParticle(w: number, h: number, tx: number, ty: number): Particle {
  return {
    x: rand(0, w),
    y: rand(0, h),
    tx,
    ty,
    vx: rand(-0.6, 0.6),
    vy: rand(-0.6, 0.6),
    r: rand(0.9, 1.7),
    bucket: Math.floor(Math.random() * ALPHAS.length),
    k: rand(0.012, 0.03),
    damp: rand(0.84, 0.9),
    vis: 1,
    want: true,
    mb: 3,
  };
}

/** Scan an offscreen canvas and return the pixel points as targets. */
function samplePoints(
  off: HTMLCanvasElement,
  offCtx: CanvasRenderingContext2D,
  gap: number,
  cap: number
): { x: number; y: number }[] {
  const { data } = offCtx.getImageData(0, 0, off.width, off.height);
  const targets: { x: number; y: number }[] = [];
  for (let y = 0; y < off.height; y += gap) {
    for (let x = 0; x < off.width; x += gap) {
      if (data[(y * off.width + x) * 4 + 3] > 100) targets.push({ x, y });
    }
  }
  // Keep the shape but stay under the particle budget
  if (targets.length > cap) {
    const strided: { x: number; y: number }[] = [];
    const stride = targets.length / cap;
    for (let i = 0; i < cap; i++) strided.push(targets[Math.floor(i * stride)]);
    return strided;
  }
  return targets;
}

/** sessionStorage key: set once the intro has played in this tab/session. */
export const INTRO_SEEN_KEY = "jafan:intro-seen";

export default function LoadingScreen() {
  const [finished, setFinished] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);
  const skipRef = useRef<(() => void) | null>(null);
  const [canSkip, setCanSkip] = useState(true);

  useEffect(() => {
    // Already played this session → never mount the intro again. The inline
    // script in the root layout has already hidden it (no flash); here we
    // just finish the state machine the same way a completed intro would.
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      /* storage blocked → play it */
    }
    if (seen) {
      document.documentElement.classList.add("app-loaded");
      const id = requestAnimationFrame(() => setFinished(true));
      return () => cancelAnimationFrame(id);
    }

    const wrapper = wrapperRef.current;
    const maskLayer = maskRef.current;
    const ring = ringRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !maskLayer || !ring || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let cancelled = false;
    let raf = 0;
    let last = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const particles: Particle[] = [];

    // Shape targets, rebuilt on resize
    let worldPaths: Path2D[] | null = null;
    let worldTargets: { x: number; y: number }[] = [];
    let textTargets: { x: number; y: number }[] = [];
    let fontFamily = "sans-serif";

    // Which phase's targets should be re-applied after a resize
    let activeKey: "scatter" | "world" | "text" = "scatter";
    let timelineAt: { t: number; run: () => void }[] = [];
    let timelineIdx = 0;
    let startedAt = 0;
    let revealAt: number | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const particleCap = width < 640 ? 4500 : 13000;

    // ---------- body scroll lock ----------
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // ---------- drawing ----------
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = DOT;
      for (let b = 0; b < ALPHAS.length; b++) {
        for (let m = 1; m <= 3; m++) {
          let any = false;
          ctx.globalAlpha = ALPHAS[b] * (m / 3);
          ctx.beginPath();
          for (const p of particles) {
            if (p.bucket !== b || p.mb !== m) continue;
            any = true;
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, TAU);
          }
          if (any) ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    // ---------- physics ----------
    const step = (dt: number) => {
      for (const p of particles) {
        // Spring toward home
        p.vx += (p.tx - p.x) * p.k * dt;
        p.vy += (p.ty - p.y) * p.k * dt;

        const damping = Math.pow(p.damp, dt);
        p.vx *= damping;
        p.vy *= damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Ease visibility toward the phase's want flag
        const target = p.want ? 1 : 0;
        p.vis += (target - p.vis) * Math.min(1, 0.1 * dt);
        if (Math.abs(target - p.vis) < 0.02) p.vis = target;
        p.mb = p.vis <= 0.01 ? 0 : Math.min(3, Math.ceil(p.vis * 3));

        const settled =
          Math.abs(p.tx - p.x) < SETTLE_DISTANCE &&
          Math.abs(p.ty - p.y) < SETTLE_DISTANCE &&
          Math.abs(p.vx) < SETTLE_SPEED &&
          Math.abs(p.vy) < SETTLE_SPEED;
        if (settled && p.want) {
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
        }
      }
    };

    // ---------- phase targets ----------
    const applyTargets = (targets: { x: number; y: number }[]) => {
      ensurePool(targets.length);
      for (let i = 0; i < particles.length; i++) {
        const t = targets[i];
        if (t) {
          particles[i].tx = t.x;
          particles[i].ty = t.y;
          particles[i].want = true;
        } else {
          // No target: freeze in place and fade out
          particles[i].want = false;
        }
      }
    };

    const applyScatter = () => {
      ensurePool(particles.length);
      for (const p of particles) {
        p.tx = rand(16, width - 16);
        p.ty = rand(16, height - 16);
        p.want = true;
        // A little explosion kick
        p.vx += rand(-5, 5);
        p.vy += rand(-5, 5);
      }
    };

    function ensurePool(n: number) {
      while (particles.length < n) {
        particles.push(createParticle(width, height, width / 2, height / 2));
      }
    }

    const applyActive = () => {
      if (activeKey === "world") applyTargets(worldTargets);
      else if (activeKey === "text") applyTargets(textTargets);
      else applyScatter();
    };

    // ---------- shapes ----------
    const loadWorldPaths = async () => {
      try {
        const res = await fetch("/world.svg");
        if (!res.ok) throw new Error(String(res.status));
        const svgText = await res.text();
        const doc = new DOMParser().parseFromString(
          svgText,
          "image/svg+xml"
        );
        const paths: Path2D[] = [];
        doc.querySelectorAll("path").forEach((el) => {
          const d = el.getAttribute("d");
          if (!d) return;
          try {
            paths.push(new Path2D(d));
          } catch {
            // skip malformed path
          }
        });
        if (paths.length > 0) worldPaths = paths;
      } catch {
        worldPaths = null; // offline / blocked → skip the map scene
      }
    };

    const buildWorldTargets = () => {
      if (!worldPaths || worldPaths.length === 0) {
        worldTargets = [];
        return;
      }
      const dispW = Math.min(width * 0.88, height * 0.66 * MAP_ASPECT);
      const dispH = dispW / MAP_ASPECT;
      const ox = Math.round((width - dispW) / 2);
      const oy = Math.round((height - dispH) / 2);

      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(dispW));
      off.height = Math.max(1, Math.round(dispH));
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;
      offCtx.save();
      offCtx.scale(dispW / SVG_W, dispH / SVG_H);
      offCtx.fillStyle = "#000";
      for (const path of worldPaths) offCtx.fill(path);
      offCtx.restore();

      const gap = clamp(Math.round(Math.min(width, height) / 180), 4, 10);
      worldTargets = samplePoints(off, offCtx, gap, particleCap).map((p) => ({
        x: p.x + ox,
        y: p.y + oy,
      }));
    };

    const buildTextTargets = async () => {
      try {
        await document.fonts.load(`900 32px ${fontFamily}`);
        await document.fonts.ready;
      } catch {
        // ignore — falls back to the default font
      }
      if (cancelled) return;

      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      const isMobile = width < 640;
      const lines = isMobile ? [TEXT.slice(0, 8), TEXT.slice(9)] : [TEXT];
      const longest = Math.max(...lines.map((l) => l.length), 1);
      const targetWidth = width * 0.86;
      let fontSize = isMobile
        ? Math.min(targetWidth / (longest * 0.6), height * 0.3)
        : Math.min(
            targetWidth / (TEXT.length * 0.58),
            height * 0.3
          );
      fontSize = Math.max(14, Math.floor(fontSize));

      offCtx.font = `900 ${fontSize}px ${fontFamily}`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#000";
      const lineHeight = fontSize * 1.1;
      const startY = (height - lines.length * lineHeight) / 2 + lineHeight / 2;
      lines.forEach((line, i) => {
        offCtx.fillText(line, width / 2, startY + i * lineHeight);
      });

      const gap = clamp(Math.round(Math.min(width, height) / 220), 3, 8);
      textTargets = samplePoints(off, offCtx, gap, particleCap);
    };

    // ---------- hole reveal ----------
    const startReveal = () => {
      if (revealAt !== null) return; // already opening (e.g. skipped)
      setCanSkip(false);
      revealAt = performance.now();
      wrapper.style.pointerEvents = "none";
      ring.style.opacity = "1";
    };

    const applyMask = (r: number) => {
      const gradient = `radial-gradient(circle at 50% 50%, transparent ${r}px, #000 ${r}px)`;
      maskLayer.style.maskImage = gradient;
      maskLayer.style.webkitMaskImage = gradient;
      ring.style.width = `${r * 2}px`;
      ring.style.height = `${r * 2}px`;
    };

    const stop = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      // Signal to CSS (and any listener) that the intro is over — the hero
      // title's outline → solid fill animation keys off this class.
      document.documentElement.classList.add("app-loaded");
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {
        /* ignore */
      }
      setFinished(true);
    };

    // ---------- animation loop ----------
    const frame = (now: number) => {
      raf = 0;
      if (cancelled || doneRef.current) return;

      const dt = Math.min((now - last) / 16.667, 2);
      last = now;

      if (startedAt !== 0) {
        const elapsed = now - startedAt;
        while (
          timelineIdx < timelineAt.length &&
          elapsed >= timelineAt[timelineIdx].t
        ) {
          timelineAt[timelineIdx].run();
          timelineIdx++;
        }
      }

      step(dt);
      draw();

      if (revealAt !== null) {
        const dur = reduceMotion ? REDUCED_REVEAL : REVEAL_DUR;
        const progress = clamp((now - revealAt) / dur, 0, 1);
        const maxR = Math.hypot(width, height) / 2 + 24;
        applyMask(easeInOutCubic(progress) * maxR);
        if (progress >= 1) {
          stop();
          return;
        }
      }

      raf = requestAnimationFrame(frame);
    };

    // ---------- boot ----------
    const boot = async () => {
      // Heading font, same way the footer particle text finds it
      const heading = document.querySelector(".font-heading");
      if (heading) {
        const computed = window.getComputedStyle(heading).fontFamily;
        if (computed) fontFamily = computed;
      }

      sizeCanvas();
      await loadWorldPaths();
      buildWorldTargets();
      await buildTextTargets();
      if (cancelled) return;

      ensurePool(Math.max(worldTargets.length, textTargets.length));
      applyScatter();
      draw();

      if (reduceMotion) {
        // No scatter / morphing — show the text, then open the hole
        for (const p of particles) p.vx = p.vy = 0;
        activeKey = "text";
        applyTargets(textTargets);
        for (const p of particles) {
          if (p.want) {
            p.x = p.tx;
            p.y = p.ty;
          }
        }
        draw();
        startedAt = performance.now();
        timelineAt = [{ t: REDUCED_HOLD, run: startReveal }];
      } else {
        startedAt = performance.now();
        timelineAt = worldTargets.length
          ? [
              { t: T_WORLD, run: () => { activeKey = "world"; applyTargets(worldTargets); } },
              { t: T_SCATTER, run: () => { activeKey = "scatter"; applyScatter(); } },
              { t: T_TEXT, run: () => { activeKey = "text"; applyTargets(textTargets); } },
              { t: T_REVEAL, run: startReveal },
            ]
          : [
              // No world map available — still honour the 2s text hold
              { t: 1500, run: () => { activeKey = "text"; applyTargets(textTargets); } },
              { t: 1500 + TEXT_GATHER_MS + TEXT_HOLD, run: startReveal },
            ];
      }

      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    function sizeCanvas() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (cancelled || revealAt !== null) return;
        sizeCanvas();
        buildWorldTargets();
        buildTextTargets().then(() => {
          if (cancelled) return;
          ensurePool(Math.max(worldTargets.length, textTargets.length));
          applyActive();
        });
      }, 200);
    };
    window.addEventListener("resize", onResize);

    // Skip: jump straight to the hole reveal (button, Escape).
    skipRef.current = startReveal;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") startReveal();
    };
    window.addEventListener("keydown", onKey);

    boot();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      skipRef.current = null;
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (finished) return null;

  return (
    <div
      ref={wrapperRef}
      role="status"
      aria-label="Loading Jafan University"
      data-loading-screen
      className="fixed inset-0 z-[100]"
    >
      {/* Ink layer that gets the growing circular hole punched through it */}
      <div
        ref={maskRef}
        className="absolute inset-0 overflow-hidden"
        style={{ backgroundColor: INK }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
      </div>
      {/* Skip — always available; hidden once the hole is opening */}
      {canSkip && (
        <button
          type="button"
          onClick={() => skipRef.current?.()}
          className="font-body absolute right-4 bottom-4 z-10 flex items-center gap-2 border border-white/25 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-white/80 transition-colors hover:border-white hover:bg-white hover:text-ink focus-visible:border-white focus-visible:bg-white focus-visible:text-ink focus-visible:outline-none md:right-8 md:bottom-8"
        >
          Skip
          <span aria-hidden="true">→</span>
        </button>
      )}
      {/* Thin ring riding the edge of the hole (kept outside the mask) */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50 opacity-0"
        style={{ boxShadow: "0 0 24px rgba(255,255,255,0.25)" }}
      />
    </div>
  );
}
