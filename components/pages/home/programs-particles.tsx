"use client";

import { useEffect, useRef } from "react";

/**
 * ProgramsParticles — the canvas layer for the desktop Programs chapter.
 *
 * Two stages, both driven by a shared scene-state object that the
 * section's GSAP timeline tweens — the canvas never touches
 * ScrollTrigger itself:
 *
 *  1. CLUSTER (pre-pin + act A) — a loose cloud of "teacher dust"
 *     hovering where the graduate will stand (centre of the section,
 *     just under the copy of the Impact section as it scrolls away).
 *     The dots are a grey-blue ink tone, breathe slowly and flicker
 *     like faulty projectors. The cloud fades in while the section
 *     approaches (scene.intro), so the hand-off from the Impact
 *     section reads as: photo scrolls up → dust appears below.
 *
 *  2. ASSEMBLY (act A → act B) — every dot belongs to a pixel of
 *     hero-image.png (rasterised once, sampled on a grid, colour
 *     carried from the image). As scene.assembly climbs 0 → 1 the
 *     dots leave the cloud — feet of the figure first, head last —
 *     take on the photo's own colours and lock onto the LIVE bounding
 *     rect of the <img>. When the assembly lands, the section fades
 *     the real <img> in while this layer fades out: same rect, so the
 *     swap is seamless.
 *
 *  Plus DUST — ambient motes across both bands (desktop acts C/D),
 *  parallaxed against the filmstrip, colour flipped at the horizon.
 *
 * Desktop-only by construction: the section renders this component only
 * in horizontal mode, which already requires (min-width: 1024px) AND
 * prefers-reduced-motion: no-preference. The loop pauses via
 * IntersectionObserver when scrolled away; the DPR is capped.
 */

/** Shared mutable state — tweened by the section's GSAP timeline. */
export interface ProgramsSceneState {
  intro: number; // 0→1 while the section scrolls into view (pre-pin)
  assembly: number; // 0: resting cluster → 1: graduate fully assembled
  particleAlpha: number; // master fade of the dots (0 once <img> shows)
  horizon: number; // px from viewport top to the white/ink boundary
  trackX: number; // current filmstrip translateX (dust parallax)
  dust: number; // opacity of the ambient dust
}

interface Props {
  scene: { current: ProgramsSceneState };
  imgRef: { current: HTMLImageElement | null };
  className?: string;
}

const SRC = "/images/hero-image.png";
const IMG_W = 1344; // natural size of the cutout (fallback for scale)
const IMG_H = 1170;
const STEP = 8; // sampling grid in image px
const MAX_DOTS = 4200; // thinned down if the sample overshot
const MOTES = 72; // ambient dust particles
const DPR_CAP = 1.5;

const PRIMARY = "#0C18CC"; // brand blue — motes over the white band
const LIGHT = "#FFFFFF"; // white — motes over the ink band
// "Teacher dust" — the resting cluster's grey-blue ink tone. Each dot
// is a mix of the photo pixel and this; the photo colour wins as the
// assembly completes.
const DUST_RGB = [35, 38, 52] as const;

interface Dot {
  u: number; // normalised x in the image (0..1) — assembly target
  v: number; // normalised y in the image (0..1)
  rgb: [number, number, number]; // photo pixel colour
  a: number; // sampled alpha (0..1)
  rx: number; // resting-cluster offset x, in cluster-radius units
  ry: number; // resting-cluster offset y
  d: number; // assembly stagger (0 = first to leave, 1 = last)
  s: number; // size multiplier
}

interface Mote {
  x0: number;
  y0: number;
  r: number;
  vx: number; // px/s drift
  ph: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const wrap = (v: number, max: number) => ((v % max) + max) % max;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Rasterise the cutout and keep every opaque grid pixel as a dot.
 * Resting offsets and stagger are decided once, here:
 *  - rx/ry: a soft bell around the cloud's centre (two averaged randoms),
 *    so the cluster reads as a swirl, not a disc.
 *  - d: uniform shuffle — the cloud dissolves into the figure from the
 *    feet up (the target row is baked into the convergence order via
 *    the dot's v, see the frame loop), with every dot landing exactly
 *    at assembly = 1.
 */
const sampleCutout = async (): Promise<Dot[]> => {
  try {
    const img = new Image();
    img.src = SRC;
    await img.decode();
    const w = img.naturalWidth || IMG_W;
    const h = img.naturalHeight || IMG_H;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const c = off.getContext("2d", { willReadFrequently: true });
    if (!c) return [];
    c.drawImage(img, 0, 0);
    const { data } = c.getImageData(0, 0, w, h);

    const dots: Dot[] = [];
    for (let y = 0; y < h; y += STEP) {
      for (let x = 0; x < w; x += STEP) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 110) continue;
        dots.push({
          u: x / w,
          v: y / h,
          rgb: [data[i], data[i + 1], data[i + 2]],
          a: data[i + 3] / 255,
          // Bell-ish spread, slightly wider than tall
          rx: (Math.random() + Math.random() - 1) * 0.62,
          ry: (Math.random() + Math.random() - 1) * 0.55,
          d: Math.random(),
          s: rand(0.75, 1.65),
        });
      }
    }
    if (dots.length > MAX_DOTS) {
      const keep = MAX_DOTS / dots.length;
      return dots.filter(() => Math.random() < keep);
    }
    return dots;
  } catch {
    // offline / decode failure → no assembly, section still works
    return [];
  }
};

export default function ProgramsParticles({
  scene,
  imgRef,
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let raf = 0;
    let running = false;
    let dots: Dot[] = [];
    let motes: Mote[] = [];
    let W = 1;
    let H = 1;

    /* ------------------------------------------------------------------ */
    /* Sizing — DPR-capped backing store + a fresh mote field              */
    /* ------------------------------------------------------------------ */
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: MOTES }, () => ({
        x0: rand(0, W),
        y0: rand(0, H),
        r: rand(1, 1.8),
        vx: rand(3, 13),
        ph: rand(0, Math.PI * 2),
      }));
    };

    /* ------------------------------------------------------------------ */
    /* Frame                                                               */
    /* ------------------------------------------------------------------ */
    const frame = (now: number) => {
      raf = 0;
      if (cancelled || !running) return;
      const st = scene.current;
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;

      // --- cluster → assembly: dots morphing into the graduate ---
      const img = imgRef.current;
      if (img && dots.length > 0 && st.particleAlpha > 0.004 && st.intro > 0.004) {
        const rect = img.getBoundingClientRect();
        if (rect.width > 1 && rect.height > 1) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          // Cluster radius follows the photo's width, clamped sane.
          const CR = Math.min(150, Math.max(80, rect.width * 0.13));
          // Dot size follows the photo's rendered scale (it shrinks on zoom-out).
          const base = Math.min(2.4, Math.max(1, (rect.height / IMG_H) * 2.4));
          // Slow breathing of the resting cloud, dying as it assembles.
          const breath = 1 + Math.sin(t * 1.1) * 0.035 * (1 - clamp01(st.assembly));
          // Hand-off drift: while the section approaches (intro 0 → 1) the
          // cloud starts high — toward the Impact photo that is scrolling
          // away — and sinks into the figure's place. Reads as dust pouring
          // down from the previous section before it condenses.
          const cloudCy = cy - (1 - clamp01(st.intro)) * rect.height * 0.6;

          for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            // Staggered progress: dots with small d leave first; every
            // dot is exactly home at assembly = 1.
            const l = clamp01(st.assembly * 1.3 - d.d * 0.3);
            const e = 1 - Math.pow(1 - l, 3); // expo-ish settle
            // Projector-like flicker, strong in the cloud, still at rest.
            const flick =
              0.72 + 0.28 * Math.sin(t * 3 + d.d * 9.4) * (1 - e * 0.7);
            const alpha =
              st.intro * st.particleAlpha * (0.5 + 0.5 * l) * d.a * flick;
            if (alpha <= 0.012) continue;

            // Resting point → shape point.
            const hx = cx + d.rx * CR * breath;
            const hy = cloudCy + d.ry * CR * breath;
            const tx = rect.left + d.u * rect.width;
            const ty = rect.top + d.v * rect.height;
            const x = hx + (tx - hx) * e;
            const y = hy + (ty - hy) * e;

            const size = 1.3 + (base * d.s - 1.3) * e;
            // Colour: dust tone → photo pixel as the dot lands.
            const k = 0.78 * (1 - e);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = `rgb(${Math.round(d.rgb[0] + (DUST_RGB[0] - d.rgb[0]) * k)},${Math.round(
              d.rgb[1] + (DUST_RGB[1] - d.rgb[1]) * k,
            )},${Math.round(d.rgb[2] + (DUST_RGB[2] - d.rgb[2]) * k)})`;
            ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
          }
          ctx.globalAlpha = 1;
        }
      }

      // --- ambient dust: horizon-aware colour, parallaxed with the track ---
      if (st.dust > 0.004 && motes.length > 0) {
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const x = wrap(m.x0 + t * m.vx + st.trackX * 0.22, W);
          const y = m.y0 + Math.sin(t * 0.6 + m.ph) * 8;
          const over = y < st.horizon;
          ctx.globalAlpha = st.dust * (over ? 0.32 : 0.5);
          ctx.fillStyle = over ? PRIMARY : LIGHT;
          ctx.fillRect(x, y, m.r, m.r);
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (running || cancelled) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    /* ------------------------------------------------------------------ */
    /* Boot                                                                */
    /* ------------------------------------------------------------------ */
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) startLoop();
        else stopLoop();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    sampleCutout().then((result) => {
      if (!cancelled) dots = result;
    });
    startLoop();

    return () => {
      cancelled = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
    };
  }, [scene, imgRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
