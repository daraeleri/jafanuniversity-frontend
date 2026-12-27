"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Brain,
  GraduationCap,
  Scroll,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { BlurReveal } from "@/components/ui/BlurReveal";
import { useLenis } from "@/components/lenis-provider";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * ProgramsSection — the "Our Programs" chapter, staged like the
 * United Carriers services screen. It opens with the Jafan ministry
 * note (statement, blur-revealed) — part of THIS section, not a
 * section of its own.
 *
 * DESKTOP (lg+ AND no reduced-motion): one pinned chapter, ~6
 * screens of scroll scrubbed through six acts of a single GSAP
 * timeline:
 *
 *   A · STATEMENT → INK SQUARE (90% white / 10% ink) — the pre-scene
 *       shows the Jafan note (two-tone heading, body, mosaic board of
 *       cropped cutout tiles on the right), blur-revealed while the
 *       section scrolls into view. On scroll the note blurs away
 *       while the board's solid-ink tile lifts out of the grid,
 *       drifts left with a slow quarter-turn and lands exactly on
 *       top of the ink band (bottom edge flush with the horizon).
 *   B · BEAT — the square rests on the ink edge; the field is quiet
 *       (a half beat only — the unfurl into the campus begins right after).
 *   C · ZOOM-OUT — the ink horizon rises 90vh → 50vh (sine.inOut)
 *       and the silhouette row rides it up; the ink square unfurls
 *       into the campus silhouette — the ink plate dissolves, the
 *       figure stays: nothing framed.
 *   D · FILMSTRIP — the ink band carries the horizontal chapter:
 *       intro panel (kicker, two-tone headline, lead, CTA), then one
 *       card per degree level (01–05, containerAnimation reveals),
 *       then the closing panel. On the white side the remaining five
 *       silhouette figures rise from behind the ink edge, in order
 *       (studentOnDesk → peopleTogether → equipped → serve →
 *       graduation), the last one landing as the scroll runs out.
 *       Ghost word travels in 1:1 sync with the strip, "NN / 05" readout tracks the
 *       centred level.
 *   E · EXIT — the ink band rises 50vh → 100vh and swallows the
 *       scene; the filmstrip fades with it — the program is gone.
 *   F · THE BANGLE — the ink recedes to a thin stripe centred on
 *       the page: a black bangle floating in full white. The
 *       silhouette figures ride the band's top edge down and end
 *       standing on it, feet on the line; the ghost word dissolves
 *       on the way.
 *
 * MOBILE / reduced-motion: nothing pins — a vertical stack: the
 * statement (text left, mosaic board right) → the static silhouette
 * row standing on the ink edge → ink panel with the two-tone
 * headline, lead, CTA and the five levels as stacked,
 * hairline-divided cards. GSAP only does gentle vertical fade-ups.
 *
 * The mode is chosen in a layout effect (SSR renders the vertical
 * stack, so no-JS and crawlers always get usable markup).
 */

type Mode = "horizontal" | "vertical";

/** Layout effect on the client, plain effect during SSR (no warning). */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Degree levels — five stages of formation, one card each. */
const LEVELS = [
  { slug: "certificate", Icon: Award },
  { slug: "diploma", Icon: Scroll },
  { slug: "bachelor", Icon: GraduationCap },
  { slug: "masters", Icon: Brain },
  { slug: "doctorate", Icon: BookOpen },
] as const;

type Level = (typeof LEVELS)[number];

/* Timeline choreography: each act is 1 duration unit except the beat
   (0.5) and the filmstrip (4). Scroll length = TOTAL × 0.72 viewports. */
const ACT = { A: 0, B: 0.5, C: 1.5, D: 2.5, E: 6.5, F: 7.5 } as const;
const D_LEN = 4;
const TOTAL = 8.5; // A(1) + B(0.5) + C(1) + D(4) + E(1) + F(1)
const SCROLL_PER_ACT = 0.72; // viewports of scroll per duration unit

const WHITE_VH = 90; // pre-scene: white band height (ink takes the rest)
const HORIZON_VH = 50; // after the zoom-out
const BANGLE_VH = 10; // the exit stripe — a thin band, mid-page
const BANGLE_BOTTOM_VH = (100 - BANGLE_VH) / 2; // vertically centred
const GHOST_SIZE = "26vh";
const GHOST_FAINT = "rgba(12,24,204,0.04)";
const GHOST_DIM = "rgba(12,24,204,0.10)";
const GHOST_BRIGHT = "rgba(12,24,204,0.20)";

/* ---- Silhouette strip — six figures standing on the ink edge ----
   These PNGs are black silhouettes on transparency. Every figure
   lives in the SAME frame size as the campus box; inside it the
   content is trimmed to the pixels it actually paints (cx/cy/cw/ch)
   and fitted bottom-aligned, so the silhouettes themselves touch the
   ink line, 12px apart. Order: campus → studentOnDesk →
   peopleTogether → equipped → serve → graduation. Campus is figure
   one: it starts as the mosaic board's solid-ink tile and "curves
   out" of it during the zoom-out; the other five rise from behind
   the ink band while the filmstrip scrolls. */
type Silhouette = {
  src: string;
  /** Intrinsic canvas (next/image). */
  w: number;
  h: number;
  /** Content box inside the canvas — the pixels that actually paint. */
  cx: number;
  cy: number;
  cw: number;
  ch: number;
};

const CAMPUS: Silhouette = {
  src: "/images/silhouette/campus.png",
  w: 512,
  h: 512,
  cx: 0,
  cy: 55,
  cw: 512,
  ch: 402,
};

const SILHOUETTES: Silhouette[] = [
  {
    src: "/images/silhouette/studentOnDesk.png",
    w: 512,
    h: 512,
    cx: 0,
    cy: 0,
    cw: 512,
    ch: 350,
  },
  {
    src: "/images/silhouette/peopleTogether.png",
    w: 512,
    h: 512,
    cx: 0,
    cy: 55,
    cw: 512,
    ch: 350,
  },
  {
    src: "/images/silhouette/equipped.png",
    w: 512,
    h: 512,
    cx: 0,
    cy: 0,
    cw: 512,
    ch: 402,
  },
  {
    src: "/images/silhouette/serve.png",
    w: 512,
    h: 512,
    cx: 0,
    cy: 0,
    cw: 512,
    ch: 402,
  },
  {
    src: "/images/silhouette/graduation.png",
    w: 512,
    h: 512,
    cx: 0,
    cy: 55,
    cw: 512,
    ch: 402,
  },
];

const STRIP_MARGIN_VW = 6; // matches the page's px-[6vw] rhythm
const STRIP_GAP = 12; // px between adjacent figures
const FRAME_VH = 16; // figure height before the width cap

/** Aspect ratio of a figure's painted content (width / height). */
const contentAspect = (s: Silhouette) => s.cw / s.ch;

/** Aspect ratio of the campus — figure one, and the traveler's box. */
const CAMPUS_ASPECT = CAMPUS.cw / CAMPUS.ch;

/** Combined aspect of the whole row: the campus slot, then every
    figure — each slot cut to its OWN content aspect so no figure is
    ever cropped at the sides. */
const ROW_ASPECT = SILHOUETTES.reduce(
  (sum, s) => sum + contentAspect(s),
  CAMPUS_ASPECT,
);

/** Height of one silhouette slot (px): 16vh, capped so the whole
    row (plus its gaps) always fits inside the 6vw margins. */
const frameH = () =>
  Math.min(
    (window.innerHeight * FRAME_VH) / 100,
    (window.innerWidth * ((100 - 2 * STRIP_MARGIN_VW) / 100) -
      STRIP_GAP * SILHOUETTES.length) /
      ROW_ASPECT,
  );

/** Style that scales a silhouette so its painted content FILLS its
    slot exactly. Each slot already carries the content's own aspect
    (see the row markup), so the figure keeps its true proportions —
    feet on the ink, no side cropping. All percentages are therefore
    measured against the cropped content box (cw × ch); the padded
    canvas merely overhangs it. The rendered image is at least as
    tall as the slot, so the riser tween can slide the WHOLE image
    (padding included) below the ink edge — nothing, not even faint
    pixels in the canvas padding, can peek out while a figure waits
    hidden. */
function cropStyle(s: Silhouette): CSSProperties {
  return {
    // Canvas size relative to the content box it must fill.
    width: `${(s.w / s.cw) * 100}%`,
    height: `${(s.h / s.ch) * 100}%`,
    // Overhang the canvas padding so the CONTENT lands at 0/0.
    left: `${-(s.cx / s.cw) * 100}%`,
    top: `${-(s.cy / s.ch) * 100}%`,
  };
}

/**
 * Square tile fit for a silhouette: scale the 512×512 canvas so its
 * PAINTED content box (cx/cy/cw/ch) fits inside the tile and centred.
 * The canvases carry transparent padding and the figure sits off-centre
 * (cy is 0 or 55), so a plain `object-contain` would leave the figure
 * lopsided once the tile is rotated. Percentages resolve against the
 * square tile (width === height), so scaling stays undistorted.
 */
function tileFitStyle(s: Silhouette): CSSProperties {
  const box = Math.max(s.cw, s.ch); // fit the content, not the canvas
  return {
    width: `${(s.w / box) * 100}%`,
    height: `${(s.h / box) * 100}%`,
    left: `${50 - ((s.cx + s.cw / 2) / box) * 100}%`,
    top: `${50 - ((s.cy + s.ch / 2) / box) * 100}%`,
  };
}

/** Distance from the viewport top to the white/ink horizon (px). */
const horizonPx = (vh: number) => (window.innerHeight * vh) / 100;

/** Left edge of the strip (px). */
const stripLeftPx = () => (window.innerWidth * STRIP_MARGIN_VW) / 100;

/**
 * Layout box of `el` relative to `root`, in offset terms — immune to
 * transforms, so framer-motion's scale-up on the mosaic can't skew
 * where the ink square starts its flight.
 */
function layoutBox(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/* ---- Statement mosaic — the same DNA as the Impact pin-board ----
   Perfect squares driven by the shared mosaicRand hash: cropped photo
   cells (three crop variants of the same cutout, some duotoned with
   the palette) interleaved with solid blocks and tints. The (3, 4)
   offset yields a balanced 3×3 — five photo tiles, one solid primary,
   one solid ink, two light tints. */
const STATEMENT_CROPS = [
  "object-top scale-[1.45]",
  "object-center scale-[1.15]",
  "object-bottom scale-[1.45]",
];

type StatementTile =
  | { kind: "photo"; crop: string; tint?: string }
  | { kind: "block"; cls: string };

function statementTiles(cols: number, rows: number): StatementTile[] {
  const cells: StatementTile[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = mosaicRand(r + 3, c + 4);
      const crop =
        STATEMENT_CROPS[
          Math.floor(mosaicRand(r + 9, c + 1) * STATEMENT_CROPS.length) %
            STATEMENT_CROPS.length
        ];
      if (v < 0.34) {
        cells.push({ kind: "photo", crop });
      } else if (v < 0.46) {
        cells.push({
          kind: "photo",
          crop,
          tint: v < 0.4 ? "bg-primary/40" : "bg-ink/25",
        });
      } else if (v < 0.58) {
        cells.push({ kind: "block", cls: "bg-primary" });
      } else if (v < 0.67) {
        cells.push({ kind: "block", cls: "bg-ink" });
      } else if (v < 0.78) {
        cells.push({ kind: "block", cls: "bg-primary/20" });
      } else {
        cells.push({ kind: "block", cls: "bg-ink/10" });
      }
    }
  }
  return cells;
}

/* The board's solid-ink tile — the traveler that flies to the ink
   band and becomes the campus frame. Deterministic (same hash), so
   the render and the choreography always agree on which cell it is. */
const INK_TILE_INDEX = statementTiles(3, 3).findIndex(
  (t) => t.kind === "block" && t.cls === "bg-ink",
);

/** Per-level data for the filmstrip cards (credits only where confirmed). */
const CARD_CREDITS: Record<string, number | null> = {
  certificate: null,
  diploma: null,
  bachelor: 180,
  masters: 120,
  doctorate: 180,
};

/** Corner mosaic — the section's signature, in white tints. */
function CardTiles({ seed }: { seed: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-0 grid w-32 grid-cols-4"
    >
      {Array.from({ length: 12 }, (_, i) => {
        const v = mosaicRand(seed + Math.floor(i / 4), i % 4);
        return (
          <span
            key={i}
            className={`aspect-square ${
              v < 0.3 ? "bg-white/25" : v < 0.5 ? "bg-white/10" : v < 0.62 ? "bg-white" : ""
            }`}
          />
        );
      })}
    </div>
  );
}

export default function ProgramsSection({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");
  const tCommon = useTranslations("common");

  const sectionRef = useRef<HTMLElement>(null);
  const statementRef = useRef<HTMLDivElement>(null);
  const collageRef = useRef<HTMLDivElement>(null);
  const inkCellRef = useRef<HTMLDivElement>(null);
  const travelerRef = useRef<HTMLDivElement>(null);
  const travelerBgRef = useRef<HTMLDivElement>(null);
  const campusImgRef = useRef<HTMLImageElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const ghostLayerRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const inkBandRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLAnchorElement>(null);
  const assemblyReadoutRef = useRef<HTMLSpanElement>(null);
  const counterWrapRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  const [mode, setMode] = useState<Mode>("vertical");
  const lenis = useLenis();
  const reduceMotion = useReducedMotion();

  /* Decide the mode before paint: the filmstrip needs a wide viewport
     AND no reduced-motion preference; everything else gets the stack. */
  useIsomorphicLayoutEffect(() => {
    const mq = window.matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    const update = () => setMode(mq.matches ? "horizontal" : "vertical");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /* ============ DESKTOP — pinned 5-act scrub ============ */
  /* MUST be a layout effect: ScrollTrigger's pin wraps <section> in a
     .pin-spacer div, and React removes deleted host nodes during the
     mutation phase — before passive (useEffect) cleanups run. Reverting
     the context here unwraps the spacer first, so React's removeChild
     targets a node that is actually its child (otherwise: NotFoundError
     "The node to be removed is not a child of this node"). */
  useIsomorphicLayoutEffect(() => {
    if (mode !== "horizontal") return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      const statement = statementRef.current;
      const inkCell = inkCellRef.current;
      const traveler = travelerRef.current;
      const travelerBg = travelerBgRef.current;
      const campusImg = campusImgRef.current;
      const strip = stripRef.current;
      const track = trackRef.current;
      const ghost = ghostRef.current;
      const ghostLayer = ghostLayerRef.current;
      const band = inkBandRef.current;
      const intro = introRef.current;
      const firstCard = firstCardRef.current;
      const readout = assemblyReadoutRef.current;
      const counterWrap = counterWrapRef.current;
      if (
        !section ||
        !statement ||
        !inkCell ||
        !traveler ||
        !travelerBg ||
        !campusImg ||
        !strip ||
        !track ||
        !ghost ||
        !ghostLayer ||
        !band ||
        !intro ||
        !firstCard ||
        !readout ||
        !counterWrap
      )
        return;

      // Distance the filmstrip must travel: its full width minus one screen.
      const distance = () => Math.max(1, track.scrollWidth - window.innerWidth);
      // The ghost word travels the SAME distance as the filmstrip (1:1
      // sync, same duration/ease). The word is repeated so the line is
      // always long enough to cover that distance; the min() is only a
      // guard against ever scrolling past its end.
      const ghostDistance = () =>
        Math.min(distance(), Math.max(0, ghost.scrollWidth - window.innerWidth));

      // The mosaic's ink tile, in section coordinates (layoutBox).
      const tileBox = () => layoutBox(inkCell, section);

      /* Strip starting state: figures stand on the pre-scene horizon
         (bottom = the ink band's top edge); the risers hang below
         the edge — clipped by their own frame — until act D lifts
         them. Height is JS-driven (frameH) so the row always fits. */
      gsap.set(strip, { visibility: "visible", height: () => frameH() });
      gsap.set(gsap.utils.toArray<HTMLElement>("[data-rise]", strip), {
        yPercent: 100,
      });
      /* The traveler IS the mosaic's ink square from the first frame:
         parked exactly on its (now empty) grid cell, it lifts out in
         act A. The campus photo counter-turns the square's slow
         quarter-turn, so the figure reads upright while it rotates. */
      gsap.set(traveler, {
        autoAlpha: 1,
        left: () => tileBox().x,
        top: () => tileBox().y,
        width: () => tileBox().w,
        height: () => tileBox().h,
      });
      gsap.set(campusImg, { rotation: 90, opacity: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current!,
          start: "top top",
          end: () =>
            `+=${Math.round(window.innerHeight * TOTAL * SCROLL_PER_ACT)}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            // Filmstrip progress (0 before act D, 1 after it).
            const dStart = ACT.D / TOTAL;
            const dProg = Math.min(
              1,
              Math.max(0, (self.progress - dStart) / (D_LEN / TOTAL)),
            );

            // "NN / 05 — kicker" readout: which level is centred now.
            if (progressRef.current && firstCard.offsetWidth > 0) {
              const centre = distance() * dProg + window.innerWidth / 2;
              const idx = Math.floor(
                (centre - intro.offsetWidth) / firstCard.offsetWidth,
              );
              const clamped = Math.min(
                LEVELS.length,
                Math.max(1, idx + 1),
              );
              progressRef.current.textContent = String(clamped).padStart(2, "0");
            }
          },
        },
      });

      // Keep the strip glued to the horizon across every refresh.
      tl.set(strip, { height: () => frameH() }, 0);

      /* ---------- STATEMENT — pre-pin fade-ups ----------
         The note's text reveals itself with BlurReveal (framer-motion)
         while the section scrolls into view; these are the non-text
         bits: kicker, collage, CTA. */
      gsap.utils
        .toArray<HTMLElement>("[data-vanim]", statement)
        .forEach((el) => {
          gsap.from(el, {
            y: 28,
            autoAlpha: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
        });

      /* ---------- ACT A — the note blurs out, the ink tile flies ----------
         The statement (text + mosaic photos) dissolves while the
         board's solid-ink tile lifts out of the grid, drifts left
         with a slow quarter-turn, and lands exactly on top of the
         ink band — bottom edge flush with the 90vh horizon, left
         edge aligned with the strip's first frame. */
      tl.fromTo(
        statement,
        { filter: "blur(0px)", y: 0, autoAlpha: 1 },
        {
          filter: "blur(14px)",
          y: -30,
          autoAlpha: 0,
          duration: 0.5,
          ease: "power2.inOut",
          immediateRender: false,
        },
        ACT.A + 0.05,
      );
      tl.fromTo(
        traveler,
        {
          autoAlpha: 1,
          rotation: 0,
          left: () => tileBox().x,
          top: () => tileBox().y,
          width: () => tileBox().w,
          height: () => tileBox().h,
        },
        {
          rotation: -90,
          left: stripLeftPx(),
          top: () => horizonPx(WHITE_VH) - tileBox().h,
          duration: 0.85,
          ease: "sine.inOut",
          immediateRender: false,
        },
        ACT.A + 0.05,
      );
      tl.fromTo(
        readout,
        { y: 10, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" },
        ACT.A + 0.05,
      );

      /* ---------- ACT B — a beat: the square rests on the ink edge ---------- */
      tl.to(readout, {
        y: -12,
        autoAlpha: 0,
        duration: 0.35,
        ease: "power2.in",
      }, ACT.B + 0.65);

      /* ---------- ACT C — the zoom-out (90/10 → 50/50) ----------
         The horizon rises and the strip rides it up; the ink square
         unfurls into the campus frame — same easing on both, so the
         square lands exactly inside the strip's first frame at every
         scroll position. The photo counter-rotates as the frame
         straightens: it stays upright while the aperture turns. */
      tl.to(band, {
        height: `${HORIZON_VH}vh`,
        duration: 1,
        ease: "sine.inOut",
      }, ACT.C);
      tl.to(ghostLayer, {
        height: `${HORIZON_VH}vh`,
        duration: 1,
        ease: "sine.inOut",
      }, ACT.C);
      tl.to(ghost, {
        color: GHOST_DIM,
        duration: 1,
        ease: "none",
      }, ACT.C);
      tl.to(strip, {
        bottom: `${100 - HORIZON_VH}vh`,
        duration: 1,
        ease: "sine.inOut",
      }, ACT.C);
      tl.to(traveler, {
        rotation: 0,
        left: stripLeftPx(),
        top: () => horizonPx(HORIZON_VH) - frameH(),
        width: () => frameH() * (CAMPUS.cw / CAMPUS.ch),
        height: () => frameH(),
        duration: 1,
        ease: "sine.inOut",
      }, ACT.C);
      tl.to(campusImg, { rotation: 0, duration: 1, ease: "sine.inOut" }, ACT.C);
      // The square dissolves into the silhouette the moment the
      // camera starts pulling back: the ink plate fades out while
      // the figure fades in — no frame at the end.
      tl.to(
        travelerBg,
        { opacity: 0, duration: 0.35, ease: "none" },
        ACT.C,
      );
      tl.fromTo(
        campusImg,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: "none", immediateRender: false },
        ACT.C,
      );
      // Un-hide the ghost word only NOW — the pre-scene stays quiet
      // (white only), the chapter announces itself on zoom.
      tl.fromTo(
        ghostLayer,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.45, ease: "none" },
        ACT.C + 0.3,
      );

      /* ---------- ACT D — the horizontal filmstrip ---------- */
      // Hidden through the pre-scene; the intro panel is the first thing
      // the strip shows, exactly like the reference.
      gsap.set(track, { autoAlpha: 0 });
      tl.set(track, { autoAlpha: 1 }, ACT.D);

      const trackTween = tl.to(
        track,
        { x: () => -distance(), ease: "none", duration: D_LEN },
        ACT.D,
      );
      tl.to(ghost, {
        x: () => -ghostDistance(),
        ease: "none",
        duration: D_LEN,
      }, ACT.D);
      tl.fromTo(
        counterWrap,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.25, ease: "none" },
        ACT.D + 0.05,
      );
      // Intro panel children un-blur as the strip starts moving — the
      // ink band's copy arrives like the rest of the section: blurred
      // → focused (word-reveal equivalents live in the vertical stack).
      tl.from(
        [intro.children],
        {
          y: 26,
          autoAlpha: 0,
          filter: "blur(10px)",
          duration: 0.55,
          ease: "power3.out",
          stagger: 0.12,
          immediateRender: false,
        },
        ACT.D + 0.05,
      );

      /* Silhouette frames — rise from behind the ink edge, 12px apart,
         in order, spread across the whole filmstrip scroll: the last
         one lands just before the section's exit. */
      tl.fromTo(
        gsap.utils.toArray<HTMLElement>("[data-rise]", strip),
        { yPercent: 100 },
        {
          yPercent: 0,
          duration: 0.6,
          ease: "expo.out",
          stagger: 0.7,
        },
        ACT.D + 0.45,
      );

      // Cards + closing panel un-blur as they arrive (container-aware),
      // the filmstrip's equivalent of the project's BlurReveal.
      gsap.utils
        .toArray<HTMLElement>("[data-chapter-reveal]", sectionRef.current!)
        .forEach((el) => {
          gsap.from(el.querySelectorAll("[data-cardpart]"), {
            y: 34,
            autoAlpha: 0,
            filter: "blur(8px)",
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.07,
            scrollTrigger: {
              trigger: el,
              containerAnimation: trackTween,
              start: "left 80%",
              once: true,
            },
          });
        });

      /* ---------- ACT E — the ink takes the screen ---------- */
      tl.to(band, {
        height: "100vh",
        duration: 1,
        ease: "power2.in",
      }, ACT.E);
      tl.to(ghostLayer, {
        height: "100vh",
        duration: 1,
        ease: "power2.in",
      }, ACT.E);
      tl.to(ghost, { color: GHOST_BRIGHT, duration: 1, ease: "none" }, ACT.E);
      tl.to(counterWrap, { autoAlpha: 0, duration: 0.3 }, ACT.E + 0.1);
      // The filmstrip fades while the band swallows the screen — by
      // the end of the act the program itself is gone.
      tl.to(track, { autoAlpha: 0, duration: 0.5, ease: "none" }, ACT.E + 0.25);

      /* ---------- ACT F — the bangle ----------
         The chapter's final frame: the ink recedes from full-screen
         to a thin stripe centred on the page — a black bangle
         floating in full white. The silhouette figures ride the
         band's top edge down and end standing on it, feet on the
         line; the ghost word dissolves on the way. */
      tl.to(
        band,
        {
          height: `${BANGLE_VH}vh`,
          bottom: `${BANGLE_BOTTOM_VH}vh`,
          duration: 1,
          ease: "sine.inOut",
        },
        ACT.F,
      );
      tl.to(
        strip,
        {
          bottom: `${BANGLE_BOTTOM_VH + BANGLE_VH}vh`,
          duration: 1,
          ease: "sine.inOut",
        },
        ACT.F,
      );
      tl.to(
        traveler,
        {
          top: () =>
            horizonPx(100 - BANGLE_BOTTOM_VH - BANGLE_VH) - frameH(),
          duration: 1,
          ease: "sine.inOut",
        },
        ACT.F,
      );
      tl.to(
        ghostLayer,
        { autoAlpha: 0, duration: 0.4, ease: "none" },
        ACT.F + 0.05,
      );
      // The figures dissolve as the stripe settles — the chapter ends
      // on nothing but white and the bangle.
      tl.to(
        [strip, traveler],
        { autoAlpha: 0, duration: 0.3, ease: "none" },
        ACT.F + 0.7,
      );
    }, sectionRef);

    // Widths change once images/fonts settle — recalculate the pin.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, [mode]);

  /* ============ LENIS ↔ ScrollTrigger sync (desktop only) ============ */
  useEffect(() => {
    if (mode !== "horizontal" || !lenis) return;
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    ScrollTrigger.refresh();
    return () => {
      lenis.off("scroll", onScroll);
    };
  }, [mode, lenis]);

  /* ============ MOBILE/vertical — gentle fade-ups only ============ */
  useEffect(() => {
    if (mode !== "vertical") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-vanim]").forEach((el) => {
        gsap.from(el, {
          y: 32,
          autoAlpha: 0,
          duration: 0.75,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [mode]);

  /** Shared card innards — number, icon chip, name, duration pill,
      one-liner. No hover states: the cards read as chapters, not
      buttons. `blur` (vertical stack) reveals the text with the
      project's word-by-word BlurReveal; desktop cards blur in via
      data-cardpart. */
  const cardBody = (lv: Level, i: number, blur = false) => (
    <>
      <span
        data-cardpart
        className="font-body text-[11px] tracking-[0.3em] text-white/35"
      >
        {String(i + 1).padStart(2, "0")}
      </span>
      <span
        data-cardpart
        className="grid aspect-square w-14 shrink-0 place-items-center border border-white/25 text-white/70"
      >
        <lv.Icon size={22} strokeWidth={1.5} />
      </span>
      {blur ? (
        <BlurReveal
          as="h3"
          className="font-heading text-2xl leading-tight font-bold uppercase text-white"
          stagger={0.05}
        >
          {t(`levels.${lv.slug}.name`)}
        </BlurReveal>
      ) : (
        <h3
          data-cardpart
          className="font-heading text-2xl leading-tight font-bold uppercase text-white"
        >
          {t(`levels.${lv.slug}.name`)}
        </h3>
      )}
      <span
        data-cardpart
        className="self-start bg-primary px-2.5 py-1 font-body text-[10px] font-medium tracking-[0.22em] text-white uppercase"
      >
        {t(`levels.${lv.slug}.duration`)}
      </span>
      {blur ? (
        <BlurReveal
          className="font-body max-w-[34ch] text-sm leading-relaxed text-white/55"
          stagger={0.02}
        >
          {t(`levels.${lv.slug}.blurb`)}
        </BlurReveal>
      ) : (
        <p
          data-cardpart
          className="font-body max-w-[34ch] text-sm leading-relaxed text-white/55"
        >
          {t(`levels.${lv.slug}.blurb`)}
        </p>
      )}
    </>
  );

  /* Closing CTA pair. `tone="white"` for the desktop filmstrip (sits on
     ink), `tone="ink"` for the mobile stack (sits back on white). */
  const buttons = (tone: "white" | "ink") => (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Button
        variant="solid"
        tone={tone}
        radius="full"
        size="lg"
        href={`/${locale}/programs`}
        icon={<ArrowUpRight size={18} />}
      >
        {t("cta")}
      </Button>
      <Button
        variant="outline"
        tone={tone}
        radius="full"
        size="lg"
        href={`/${locale}/apply`}
      >
        {tCommon("apply")}
      </Button>
    </div>
  );

  /* Mosaic board renderer — tiles reveal with the Impact mosaic's
     scale-up stagger (skipped under reduced motion). The solid-ink
     tile carries a ref and renders EMPTY in horizontal mode: the
     traveler (parked on the same cell) is the square you see. */
  const statementMosaic = (cols: number, rows: number) =>
    statementTiles(cols, rows).map((tile, i) => (
      <motion.div
        key={`statement-${i}`}
        ref={i === INK_TILE_INDEX ? inkCellRef : undefined}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-8% 0px" }}
        transition={{
          duration: 0.6,
          delay: 0.15 + Math.min(i, 40) * 0.035,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`relative aspect-square overflow-hidden ${
          tile.kind === "block"
            ? i === INK_TILE_INDEX && mode === "horizontal"
              ? "" // the traveler, parked on this cell, is the square
              : tile.cls
            : "bg-primary/[0.06]"
        }`}
      >
        {tile.kind === "photo" ? (
          <>
            <Image
              src="/images/hero-image.png"
              alt=""
              aria-hidden="true"
              width={1344}
              height={1170}
              className={`absolute inset-0 h-full w-full select-none object-cover ${tile.crop}`}
            />
            {tile.tint ? (
              <span className={`absolute inset-0 ${tile.tint}`} />
            ) : null}
          </>
        ) : null}
      </motion.div>
    ));

  /* ---- Statement body — the Jafan note, shared by the desktop
          pre-scene and the vertical stack. Left: kicker, two-tone
          heading, body, CTA. Right: a mosaic board of cropped cutout
          tiles + palette blocks (Impact pin-board DNA). ---- */
  const statementBody = (
    <div className="grid w-full grid-cols-12 items-center gap-6 lg:gap-10">
      <div className="col-span-12 lg:col-span-6">
        <p
          data-vanim
          className="font-body text-xs font-medium tracking-[0.25em] text-ink/50 uppercase"
        >
          {t("statement.kicker")}
        </p>

        <h2 className="font-heading mt-5 text-[clamp(2.75rem,8.5vw,7rem)] leading-[0.85] font-extrabold tracking-tight uppercase">
          <span className="block font-medium text-primary">
            <BlurReveal as="span" stagger={0.09} blur={16}>
              {t("statement.headingTop")}
            </BlurReveal>
          </span>
          <span className="block text-ink">
            <BlurReveal as="span" delay={0.32} stagger={0.09} blur={16}>
              {t("statement.headingBottom")}
            </BlurReveal>
          </span>
        </h2>

        <div className="mt-6 max-w-[46ch]">
          <BlurReveal
            className="font-body text-base leading-relaxed text-ink/70 md:text-lg"
            stagger={0.03}
            blur={8}
            delay={0.5}
          >
            {t("statement.body")}
          </BlurReveal>
        </div>
      </div>

      {/* Mosaic board — cropped cutout tiles + palette blocks */}
      <div
        ref={collageRef}
        role="img"
        aria-label={t("statement.imageAlt")}
        className="col-span-12 grid grid-cols-3 lg:col-span-5 lg:col-start-8"
      >
        {statementMosaic(3, 3)}
      </div>
    </div>
  );

  /* Section title — split at the first space so it reads as the same
     two-tone lockup as the statement heading ("Our" primary /
     "Programs" ink; "Nos" / "Programmes" in French). */
  const [titleLead, ...titleTail] = t("title").trim().split(/\s+/);
  const titleRest = titleTail.join(" ");

  /* ==================================================================== */
  /* DESKTOP — pinned 5-act chapter                                        */
  /* ==================================================================== */
  if (mode === "horizontal") {
    return (
      <section
        ref={sectionRef}
        className="relative h-screen overflow-hidden bg-white"
      >
        {/* Readout — "00" fades in with act A (the pre-scene
            speedometer), "NN / 05" takes over once the strip runs. */}
        <div
          className="absolute top-28 left-6 z-40 font-body text-[11px] tracking-[0.3em] text-ink/45 uppercase lg:left-10"
        >
          <span
            ref={assemblyReadoutRef}
            className="inline-block will-change-transform"
            style={{ opacity: 0 }}
          >
            00
          </span>
          <div
            ref={counterWrapRef}
            className="absolute top-0 left-0 whitespace-nowrap will-change-transform"
          >
            <span ref={progressRef}>01</span>
            <span>
              {" / "}
              {String(LEVELS.length).padStart(2, "0")} — {t("title")}
            </span>
          </div>
        </div>

        {/* Ghost word — hidden until the zoom-out, bottom-anchored in the
            white band, sinks with it */}
        <div
          ref={ghostLayerRef}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-0 overflow-hidden"
          style={{ height: `${WHITE_VH}vh`, visibility: "hidden" }}
        >
          <div
            ref={ghostRef}
            className="absolute bottom-0 left-[3vw] font-heading leading-[0.8] font-extrabold tracking-tight whitespace-nowrap uppercase select-none will-change-transform"
            style={{ fontSize: GHOST_SIZE, color: GHOST_FAINT }}
          >
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="pr-[0.5em]">
                {t("title")}
              </span>
            ))}
          </div>
        </div>

        {/* Statement — the Jafan note, pre-scene (90% white / 10% ink).
            Blurs away in act A; its solid-ink tile flies out as the
            traveler below. */}
        <div
          ref={statementRef}
          className="absolute inset-x-0 top-0 z-[25] flex h-[86vh] items-center overflow-hidden px-[6vw] pt-24"
        >
          {statementBody}
        </div>

        {/* The ink square — parked on the mosaic's ink tile from the
            first frame (the tile itself renders empty in this mode),
            lifted out in act A with a slow quarter-turn onto the ink
            edge, then unfurled in act C: the ink plate dissolves and
            the campus silhouette stands on the line, no frame left. */}
        <div
          ref={travelerRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-[26] overflow-hidden will-change-transform"
        >
          <div ref={travelerBgRef} className="absolute inset-0 bg-ink" />
          <Image
            ref={campusImgRef}
            src={CAMPUS.src}
            alt=""
            aria-hidden="true"
            width={CAMPUS.w}
            height={CAMPUS.h}
            className="absolute max-w-none select-none"
            style={{ ...cropStyle(CAMPUS), opacity: 0 }}
          />
        </div>

        {/* Silhouette row — six figures standing on the ink edge,
            12px apart, no frames: each image is trimmed to its own
            content and fills its slot's full height, so the
            silhouettes themselves touch the line. The first slot is
            empty — the traveler (campus) lands there in act C; the
            rest rise from behind the band in act D, and the band
            swallows the row in act E. */}
        <div
          ref={stripRef}
          aria-hidden="true"
          className="absolute z-[15] flex items-end gap-[12px]"
          style={{
            left: `${STRIP_MARGIN_VW}vw`,
            bottom: `${100 - WHITE_VH}vh`,
            visibility: "hidden",
          }}
        >
          {/* Figure one — the traveler's landing slot (campus). */}
          <div
            className="h-full shrink-0"
            style={{ aspectRatio: `${CAMPUS.cw} / ${CAMPUS.ch}` }}
          />
          {SILHOUETTES.map((s) => (
            <div
              key={s.src}
              className="relative h-full shrink-0 overflow-hidden"
              style={{ aspectRatio: `${s.cw} / ${s.ch}` }}
            >
              {/* data-rise rides the IMAGE (not a wrapper): yPercent is
                  then a fraction of the image's own height, so the
                  whole canvas — padding included — clears the ink. */}
              <Image
                data-rise
                src={s.src}
                alt=""
                aria-hidden="true"
                width={s.w}
                height={s.h}
                className="absolute max-w-none select-none"
                style={cropStyle(s)}
              />
            </div>
          ))}
        </div>

        {/* Ink band — 10vh pre-scene horizon → 50vh stage → full ink */}
        <div
          ref={inkBandRef}
          data-navbar="black"
          className="absolute inset-x-0 bottom-0 z-30 bg-ink"
          style={{ height: `${100 - WHITE_VH}vh` }}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-white/10" />

          {/* Filmstrip — intro panel → degree levels → closing panel */}
          <div
            ref={trackRef}
            className="absolute top-0 left-0 flex h-full w-max items-stretch will-change-transform"
          >
            {/* ---- Intro panel ---- */}
            <div
              ref={introRef}
              className="relative flex h-full w-[92vw] shrink-0 items-center px-[6vw] xl:w-[80vw]"
            >
              <div className="grid w-full grid-cols-12 gap-6">
                <div className="col-span-12 md:col-span-7">
                  <p className="font-body text-xs font-medium tracking-[0.25em] text-white/50 uppercase">
                    {t("kicker")}
                  </p>
                  <h2 className="font-heading mt-4 text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.95] font-extrabold tracking-tight uppercase">
                    <span className="block text-white/30">
                      {t("headlineTop")}
                    </span>
                    <span className="block text-white">
                      {t("headlineBottom")}
                    </span>
                  </h2>
                </div>
                <div className="col-span-12 flex flex-col gap-4 md:col-span-4 md:col-start-9 md:pt-3">
                  <p className="font-body text-sm leading-relaxed text-white/55 md:text-base">
                    {t("lead")}
                  </p>
                  <p className="font-body text-sm leading-relaxed text-white/85 md:text-base">
                    {t("leadStrong")}
                  </p>
                </div>
              </div>
              <div className="absolute bottom-7 left-1/2 -translate-x-1/2">
                <Button
                  variant="outline"
                  tone="white"
                  radius="full"
                  size="lg"
                  href={`/${locale}/programs`}
                  icon={<ArrowUpRight size={18} />}
                >
                  {t("cta")}
                </Button>
              </div>
            </div>

            {/* ---- One card per degree level ---- */}
            {LEVELS.map((lv, i) => {
              const credits = CARD_CREDITS[lv.slug];
              return (
                <Link
                  key={lv.slug}
                  ref={i === 0 ? firstCardRef : undefined}
                  href={`/${locale}/programs/${lv.slug}`}
                  data-chapter-reveal
                  className={`relative mx-3 my-6 flex w-[34vw] min-w-[340px] shrink-0 flex-col justify-end gap-3 overflow-hidden p-6 text-white ${
                    i % 2 === 1 ? "border border-white/15 bg-ink" : "bg-primary"
                  }`}
                >
                  <CardTiles seed={i * 3 + 1} />
                  <span
                    data-cardpart
                    className="font-heading absolute top-4 left-6 text-[clamp(2.75rem,5vw,4.5rem)] leading-none font-extrabold tracking-tight text-white/90 tabular-nums"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3
                    data-cardpart
                    className="font-heading text-[clamp(1.75rem,3vw,2.75rem)] leading-[0.95] font-extrabold tracking-tight uppercase"
                  >
                    {t(`levels.${lv.slug}.name`)}
                  </h3>
                  <p
                    data-cardpart
                    className="font-body max-w-[40ch] text-sm leading-relaxed text-white/80"
                  >
                    {t(`levels.${lv.slug}.blurb`)}
                  </p>
                  <dl
                    data-cardpart
                    className="grid grid-cols-3 gap-4 border-t border-white/20 pt-3"
                  >
                    {[
                      [t("catalogue.duration"), t(`levels.${lv.slug}.duration`)],
                      ...(credits ? [[t("catalogue.credits"), String(credits)]] : []),
                      [t("catalogue.format"), t("catalogue.formatValue")],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className="font-body text-[0.6rem] tracking-[0.2em] uppercase opacity-60">
                          {k}
                        </dt>
                        <dd className="font-heading mt-0.5 text-base leading-tight font-medium">
                          {v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <span
                    data-cardpart
                    className="font-heading inline-flex items-center gap-2 self-start text-xs font-medium tracking-wide uppercase"
                  >
                    {t("catalogue.explore")}
                    <ArrowUpRight size={14} />
                  </span>
                </Link>
              );
            })}

            {/* ---- Closing panel ---- */}
            <div
              data-chapter-reveal
              className="flex h-full w-[46vw] min-w-[340px] shrink-0 flex-col items-center justify-center gap-7 border-l border-white/15 px-10 text-center"
            >
              <p
                data-cardpart
                className="font-heading max-w-[24ch] text-2xl leading-tight font-extrabold text-white/40 uppercase"
              >
                {t("description")}
              </p>
              <div data-cardpart>{buttons("white")}</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ==================================================================== */
  /* MOBILE / reduced-motion — white page, title box, silhouette squares  */
  /* and the five cards on a PARTIAL ink panel (wireframe).                 */
  /* ==================================================================== */
  return (
    <section ref={sectionRef} className="relative bg-white">
      {/* ---- Statement — the Jafan note (part of this section) ---- */}
      <div className="px-6 pt-28 pb-16 lg:px-12">
        {statementBody}
      </div>

      {/* ---- Title — two-tone lockup, full width of its box ---- */}
      <div className="px-6 lg:px-12">
        <div
          data-vanim
          className="border border-ink/15 px-5 py-7 text-center sm:px-8"
        >
          <h2 className="font-heading text-[clamp(2rem,9vw,4.5rem)] leading-[0.9] font-extrabold tracking-tight uppercase">
            <span className="font-medium text-primary">{titleLead}</span>{" "}
            <span className="text-ink">{titleRest}</span>
          </h2>
        </div>
      </div>

      {/* ---- Kicker, lead and CTA — on white, above the cards ---- */}
      <div className="px-6 pt-10 lg:px-12">
        <p
          data-vanim
          className="font-body text-xs font-medium tracking-[0.25em] text-ink/50 uppercase"
        >
          {t("kicker")}
        </p>
        <div className="mt-5 flex max-w-xl flex-col gap-4">
          <BlurReveal
            className="font-body text-base leading-relaxed text-ink/70"
            stagger={0.03}
            blur={8}
          >
            {t("lead")}
          </BlurReveal>
          <BlurReveal
            className="font-body text-base leading-relaxed text-ink"
            stagger={0.03}
            blur={8}
            delay={0.25}
          >
            {t("leadStrong")}
          </BlurReveal>
        </div>
        <div data-vanim className="mt-7">
          <Button
            variant="outline"
            tone="ink"
            radius="full"
            size="lg"
            href={`/${locale}/programs`}
            icon={<ArrowUpRight size={18} />}
          >
            {t("cta")}
          </Button>
        </div>
      </div>

      {/* ---- Squares + partial ink panel ----------------------------
          LEFT column: one silhouette per degree level, laid on its side
          (rotated 90° anti-clockwise), on white.
          RIGHT column: the five cards. The ink panel starts exactly
          where the cards start and bleeds past them to the right edge —
          so it never spans the full width of the screen, and its
          inset-y-0 height means it never spans the section either.
          `pr-*` on the GRID shortens the card column while the
          absolutely-positioned ink ignores that padding (it resolves
          against the padding box), which is what makes the ink peek out
          to the right of the cards. ------------------------------- */}
      <div className="mt-12 pl-6 lg:pl-12">
        <div
          data-vanim
          className="relative grid grid-cols-[3.75rem_1fr] pr-8 sm:grid-cols-[4.5rem_1fr] sm:pr-14"
        >
          <div
            aria-hidden="true"
            data-navbar="black"
            className="pointer-events-none absolute inset-y-0 right-0 left-[3.75rem] bg-ink sm:left-[4.5rem]"
          />

          {LEVELS.map((lv, i) => {
            const s = SILHOUETTES[i % SILHOUETTES.length];
            return (
              <Fragment key={lv.slug}>
                {/* Square — silhouette rotated 90° anti-clockwise */}
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center pr-2"
                >
                  <div className="relative aspect-square w-full -rotate-90 overflow-hidden">
                    <Image
                      src={s.src}
                      alt=""
                      aria-hidden="true"
                      width={s.w}
                      height={s.h}
                      className="absolute max-w-none select-none"
                      style={tileFitStyle(s)}
                    />
                  </div>
                </div>

                {/* Card — sits on the ink. `pl-6` keeps the copy off the
                    ink's left edge (the panel starts exactly where the
                    card column starts, per the wireframe); `pr-4` keeps
                    it clear of the panel's right peek. */}
                <Link
                  href={`/${locale}/programs/${lv.slug}`}
                  className={`relative flex flex-col gap-4 py-7 pl-6 pr-4 ${
                    i > 0 ? "border-t border-white/15" : ""
                  }`}
                >
                  {cardBody(lv, i, true)}
                </Link>
              </Fragment>
            );
          })}
        </div>
      </div>

      {/* ---- Closing buttons — back on white ---- */}
      <div
        data-vanim
        className="mt-14 border-t border-ink/10 px-6 pt-12 pb-24 lg:px-12"
      >
        {buttons("ink")}
      </div>
    </section>
  );
}
