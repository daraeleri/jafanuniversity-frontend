"use client";

import { useEffect, useRef } from "react";

/**
 * ParticleGlobe — the hero backdrop: a starfield plus an auto-rotating
 * earth drawn as particles, all on a single canvas.
 *
 * How the globe works:
 *
 *  1. /world.svg (equirectangular map, 1009.67 × 665.96) is rasterised
 *     once onto an offscreen canvas and sampled on a regular grid —
 *     the same technique as components/loading-screen.tsx.
 *  2. Every land pixel becomes a unit-sphere point via
 *     lon/lat → (cosφ·sinλ, sinφ, cosφ·cosλ). Points are thinned
 *     toward the poles (keep probability ∝ cosφ) so the dot density
 *     stays even on the sphere instead of clumping at the axis.
 *  3. Each frame the points spin around the Y axis (west → east), lean
 *     by a fixed tilt toward the viewer, and are projected
 *     orthographically. Back-facing points (z ≤ 0) are culled; the
 *     front ones are drawn as dots that shrink and dim toward the limb.
 *
 * The dark globe body, the blue atmosphere glow and the starfield are
 * painted by the same loop, so the whole hero backdrop costs one rAF —
 * and it pauses when the hero scrolls out of view. With
 * prefers-reduced-motion the globe is rendered as a single static
 * frame instead of animating.
 *
 * Geometry follows the canvas box: on desktop the globe sits on the
 * LEFT (text is on the right); on mobile it moves to the centre so it
 * sits BEHIND the copy. The radius always fits inside the canvas box,
 * so the whole sphere stays visible at any aspect ratio.
 *
 * Performance: the dot grid is coarser (DOT_GAP) and additionally
 * thinned (DOT_KEEP), the device-pixel-ratio backing store is capped,
 * and dot radii never scale up — the fill is the main cost on phones.
 * On mobile the spin is frozen so Africa stays centred behind the copy.
 */

// Natural size of public/world.svg (no viewBox, width/height only)
const SVG_W = 1009.6727;
const SVG_H = 665.96301;
const SAMPLE_W = 720;
const SAMPLE_GAP = 2;

// Coarser dot grid + probabilistic thinning keep the fill cheap enough
// for phones while the globe still reads as continents.
const DOT_KEEP = 0.72;

const SPIN = 0.13; // rad/s — one full turn every ~48 s
const TILT = 0.26; // rad — north pole leans toward the viewer
// Opens facing AFRICA (≈ 17° E centred under this projection framing).
const START_ANGLE = -0.3;

const ALPHAS = 6; // dot brightness buckets
const SIZES = 3; // dot size buckets
// px at globe radius 460 — never scaled up on small viewports, so the
// fill stays light on phones (dots are the main per-frame cost).
const RADII = [0.7, 1.0, 1.4];
const DPR_CAP = 1.5; // backing-store cap: full-retina fills are the #1 slowdown

const INTRO_MS = 1400; // fade-in of the whole scene
const TAU = Math.PI * 2;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  tw: boolean;
  ph: number;
}

interface ParticleGlobeProps {
  className?: string;
}

export default function ParticleGlobe({ className = "" }: ParticleGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let cancelled = false;
    let raf = 0;
    let running = false;
    let last = performance.now();
    // Reduced motion → intro is already done on the very first frame
    const start = reduceMotion ? -1e6 : performance.now();

    // Geometry (rebuilt on resize)
    let W = 0;
    let H = 0;
    let cx = 0;
    let cy = 0;
    let R = 1;
    let sizeScale = 1;
    let stars: Star[] = [];
    let mobile = false;

    // Unit-sphere land points (loaded once, spun every frame)
    let px: Float32Array | null = null;
    let py: Float32Array | null = null;
    let pz: Float32Array | null = null;

    // Drawing buckets per (alpha × size), reused every frame
    const buckets: number[][] = Array.from(
      { length: ALPHAS * SIZES },
      () => []
    );

    /* ------------------------------------------------------------------ */
    /* Sizing — canvas box → globe placement + starfield                   */
    /* ------------------------------------------------------------------ */
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      mobile = W < 1024;
      // Whole globe visible: the radius is bounded by the nearest edge
      // (left, the text column on desktop, top/bottom) with a small
      // margin — the limb is never cropped at any aspect ratio.
      const m = 0.94; // 6% breathing room
      if (mobile) {
        cx = W * 0.5;
        cy = H * 0.46;
        R = Math.min(W * 0.5, H * 0.46) * m;
      } else {
        cx = W * 0.24;
        cy = H * 0.5;
        R = Math.min(W * 0.24, W * 0.2, H * 0.46) * m;
      }
      sizeScale = clamp(R / 460, 0.75, 1.15);

      const count = clamp(Math.round((W * H) / 7000), 80, 320);
      stars = Array.from({ length: count }, () => ({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.4, 1.3),
        a: rand(0.08, 0.65),
        tw: Math.random() < 0.45,
        ph: rand(0, TAU),
      }));
    };

    /* ------------------------------------------------------------------ */
    /* Land sampling — /world.svg → unit-sphere points                     */
    /* ------------------------------------------------------------------ */
    const loadPoints = async () => {
      try {
        const res = await fetch("/world.svg");
        if (!res.ok) throw new Error(String(res.status));
        const doc = new DOMParser().parseFromString(
          await res.text(),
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
        if (paths.length === 0 || cancelled) return;

        const off = document.createElement("canvas");
        off.width = SAMPLE_W;
        off.height = Math.round((SAMPLE_W * SVG_H) / SVG_W);
        const offCtx = off.getContext("2d", { willReadFrequently: true });
        if (!offCtx) return;
        offCtx.save();
        offCtx.scale(off.width / SVG_W, off.height / SVG_H);
        offCtx.fillStyle = "#000";
        for (const path of paths) offCtx.fill(path);
        offCtx.restore();

        const { data } = offCtx.getImageData(0, 0, off.width, off.height);
        const xs: number[] = [];
        const ys: number[] = [];
        const zs: number[] = [];

        for (let y = 0; y < off.height; y += SAMPLE_GAP) {
          const lat = Math.PI / 2 - ((y + 0.5) / off.height) * Math.PI;
          const cosLat = Math.cos(lat);
          // Thin toward the poles → even density on the sphere
          const keep = Math.min(1, 1.56 * cosLat) * DOT_KEEP;
          for (let x = 0; x < off.width; x += SAMPLE_GAP) {
            if (data[(y * off.width + x) * 4 + 3] <= 100) continue;
            if (Math.random() > keep) continue;
            const lon = ((x + 0.5) / off.width) * TAU - Math.PI;
            xs.push(cosLat * Math.sin(lon));
            ys.push(Math.sin(lat));
            zs.push(cosLat * Math.cos(lon));
          }
        }

        if (cancelled) return;
        px = new Float32Array(xs);
        py = new Float32Array(ys);
        pz = new Float32Array(zs);
      } catch {
        // offline / blocked → still draw the glow + starfield
      }
    };

    /* ------------------------------------------------------------------ */
    /* Drawing                                                              */
    /* ------------------------------------------------------------------ */
    const drawStars = (now: number, intro: number) => {
      ctx.fillStyle = "#ffffff";
      for (const s of stars) {
        const tw = s.tw ? 0.65 + 0.35 * Math.sin(now * 0.0012 + s.ph) : 1;
        ctx.globalAlpha = Math.min(1, s.a * tw * intro);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawGlobe = () => {
      // Dark body — slightly lit from the bottom-left, hides stars behind it
      const body = ctx.createRadialGradient(
        cx - R * 0.3,
        cy + R * 0.35,
        R * 0.1,
        cx,
        cy,
        R
      );
      body.addColorStop(0, "#0e1020");
      body.addColorStop(0.6, "#08080f");
      body.addColorStop(1, "#050509");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // Atmosphere — additive over the body and the space around it
      ctx.globalCompositeOperation = "lighter";

      // even rim glow all the way around
      const rimR = R * 1.22;
      const rim = ctx.createRadialGradient(cx, cy, 0, cx, cy, rimR);
      rim.addColorStop(0, "rgba(0,0,0,0)");
      rim.addColorStop((R * 0.86) / rimR, "rgba(0,0,0,0)");
      rim.addColorStop(R / rimR, "rgba(37,58,255,0.7)");
      rim.addColorStop((R * 1.05) / rimR, "rgba(46,80,255,0.3)");
      rim.addColorStop((R * 1.14) / rimR, "rgba(40,64,255,0.1)");
      rim.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, W, H);

      // bright bloom on the bottom-left limb (the "light source")
      // const gx = cx - R * 0.42;
      // const gy = cy + R * 0.5;
      // const bloom = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * 1.55);
      // bloom.addColorStop(0, "rgba(14,28,150,0.16)");
      // bloom.addColorStop(0.2, "rgba(40,74,255,0.34)");
      // bloom.addColorStop(0.27, "rgba(74,114,255,0.42)");
      // bloom.addColorStop(0.36, "rgba(46,80,255,0.2)");
      // bloom.addColorStop(0.55, "rgba(30,50,200,0.05)");
      // bloom.addColorStop(1, "rgba(0,0,0,0)");
      // ctx.fillStyle = bloom;
      // ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = "source-over";
    };

    const drawDots = (intro: number) => {
      if (!px || !py || !pz) return;

      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);

      for (const b of buckets) b.length = 0;

      for (let i = 0; i < px.length; i++) {
        const x0 = px[i];
        const y0 = py[i];
        const z0 = pz[i];

        // spin around Y …
        const x1 = x0 * c + z0 * s;
        const z1 = z0 * c - x0 * s;
        // … then lean toward the viewer around X
        const y2 = y0 * ct - z1 * st;
        const z2 = y0 * st + z1 * ct;
        if (z2 <= 0.03) continue; // back face — hidden by the body

        const u = 0.45 + 0.55 * z2;
        const a = (0.18 + 0.82 * Math.pow(z2, 0.6)) * intro;
        const ai = Math.min(ALPHAS - 1, (a * ALPHAS) | 0);
        const ri = u < 0.57 ? 0 : u < 0.8 ? 1 : 2;
        const bucket = buckets[ai * SIZES + ri];
        bucket.push(cx + x1 * R, cy - y2 * R);
      }

      ctx.fillStyle = "#ffffff";
      for (let ai = 0; ai < ALPHAS; ai++) {
        ctx.globalAlpha = Math.min(1, (ai + 0.6) / ALPHAS);
        for (let ri = 0; ri < SIZES; ri++) {
          const b = buckets[ai * SIZES + ri];
          if (b.length === 0) continue;
          const r = RADII[ri] * Math.min(sizeScale, 1.15);
          ctx.beginPath();
          for (let i = 0; i < b.length; i += 2) {
            ctx.moveTo(b[i] + r, b[i + 1]);
            ctx.arc(b[i], b[i + 1], r, 0, TAU);
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawRim = (intro: number) => {
      ctx.globalAlpha = intro;
      ctx.strokeStyle = "rgba(150,175,255,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    // Spin lives in `angle`, never in the point arrays — resize
    // rebuilds geometry, not the spin state.
    let angle = START_ANGLE;

    const render = (now: number) => {
      const intro = clamp((now - start) / INTRO_MS, 0, 1);
      const eased = 1 - Math.pow(1 - intro, 3);
      ctx.clearRect(0, 0, W, H);
      drawStars(now, eased);
      ctx.globalAlpha = eased;
      drawGlobe();
      ctx.globalAlpha = 1;
      drawDots(eased);
      drawRim(eased);
    };

    /* ------------------------------------------------------------------ */
    /* Loop — spins, pauses when off-screen / reduced motion               */
    /* ------------------------------------------------------------------ */
    const frame = (now: number) => {
      raf = 0;
      if (cancelled || !running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Frozen on mobile — Africa stays centred behind the copy.
      if (!mobile) angle += SPIN * dt;
      render(now);
      raf = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (running || cancelled || reduceMotion) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    /* ------------------------------------------------------------------ */
    /* Boot                                                                 */
    /* ------------------------------------------------------------------ */
    resize();

    const ro = new ResizeObserver(() => {
      resize();
      if (reduceMotion) render(performance.now());
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    loadPoints().then(() => {
      if (cancelled) return;
      if (reduceMotion) render(performance.now());
    });
    startLoop();

    return () => {
      cancelled = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
