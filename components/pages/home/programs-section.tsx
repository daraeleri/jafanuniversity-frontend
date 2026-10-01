"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  Church,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Mic,
  Music4,
  Scale,
  Scroll,
} from "lucide-react";

import { Button } from "@/components/ui/Buttom";
import { BlurReveal } from "@/components/ui/BlurReveal";
import { useLenis } from "@/components/lenis-provider";
import { mosaicRand } from "@/components/pages/home/mosaic";
import ProgramsParticles, {
  type ProgramsSceneState,
} from "@/components/pages/home/programs-particles";

/**
 * ProgramsSection — the "Our Programs" chapter, staged like the
 * United Carriers services screen. It opens with the Jafan ministry
 * note (statement, blur-revealed) — part of THIS section, not a
 * section of its own.
 *
 * DESKTOP (lg+ AND no reduced-motion): one pinned chapter, ~6.8 screens
 * of scroll scrubbed through five acts of a single GSAP timeline:
 *
 *   A · STATEMENT → PARTICLES (90% white / 10% ink) — the pre-scene
 *       shows the Jafan note (two-tone heading, body, a mosaic board of
 *       cropped cutout tiles on the right), blur-revealed while the
 *       section scrolls into view. On scroll the note blurs away while the
 *       collage pixelates in place and the dots re-form the graduate
 *       at centre (programs-particles.tsx samples hero-image.png).
 *       A "00" readout sits under the navbar, like the reference's
 *       speedometer before the truck moves.
 *   B · GLIDE — the assembled figure fades into the real <img> while it
 *       glides left of centre; the "00" readout exits.
 *   C · ZOOM-OUT — the ink horizon rises 90vh → 50vh (sine.inOut) while
 *       the whole scene scales to 0.62 around the bottom-left: the
 *       camera pulls back, the figure climbs to stand on the line, the
 *       ghost word brightens and dust fades in across both bands.
 *   D · FILMSTRIP — the ink band carries the horizontal chapter: intro
 *       panel (kicker, two-tone headline, lead, CTA), then one card per
 *       faculty (01–10, containerAnimation reveals), then the closing
 *       panel. Ghost word counter-scrolls, figure drifts, "NN / 10"
 *       readout tracks the centred faculty.
 *   E · EXIT — the ink band rises 50vh → 100vh and swallows the scene:
 *       the page continues on full ink.
 *
 * MOBILE / reduced-motion: nothing pins — a vertical stack: the
 * statement (text left, mosaic board right) → ink panel with the
 * two-tone headline, lead, CTA and the faculties as stacked,
 * hairline-divided cards. GSAP only does gentle vertical fade-ups.
 *
 * The mode is chosen in a layout effect (SSR renders the vertical
 * stack, so no-JS and crawlers always get usable markup).
 */

type Mode = "horizontal" | "vertical";

/** Layout effect on the client, plain effect during SSR (no warning). */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Faculties — mirrors the navbar dropdown (same slugs → same routes). */
const FACULTIES = [
  { slug: "theology", labelKey: "theology", Icon: BookOpen },
  { slug: "divinity", labelKey: "divinity", Icon: Church },
  { slug: "biblicalStudies", labelKey: "biblicalStudies", Icon: Scroll },
  { slug: "ministry", labelKey: "ministry", Icon: Mic },
  { slug: "pastoralCare", labelKey: "pastoralCare", Icon: HeartHandshake },
  { slug: "churchHistory", labelKey: "churchHistory", Icon: Landmark },
  { slug: "ethics", labelKey: "ethics", Icon: Scale },
  { slug: "philosophy", labelKey: "philosophy", Icon: Brain },
  { slug: "scripture", labelKey: "scripture", Icon: GraduationCap },
  { slug: "liturgical", labelKey: "liturgical", Icon: Music4 },
] as const;

type Faculty = (typeof FACULTIES)[number];

/* Timeline choreography: each act is 1 duration unit except the
   filmstrip (4). Scroll length = TOTAL × 0.72 viewports. */
const ACT = { A: 0, B: 1, C: 2, D: 3, E: 7 } as const;
const D_LEN = 4;
const TOTAL = 8; // A(1) + B(1) + C(1) + D(4) + E(1)
const SCROLL_PER_ACT = 0.72; // viewports of scroll per duration unit

const WHITE_VH = 90; // pre-scene: white band height (ink takes the rest)
const HORIZON_VH = 50; // after the zoom-out
const GHOST_SIZE = "26vh";
const GHOST_FAINT = "rgba(12,24,204,0.04)";
const GHOST_DIM = "rgba(12,24,204,0.10)";
const GHOST_BRIGHT = "rgba(12,24,204,0.20)";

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

export default function ProgramsSection({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");
  const tNav = useTranslations("common.navbarDropdown");
  const tCommon = useTranslations("common");

  const sectionRef = useRef<HTMLElement>(null);
  const statementRef = useRef<HTMLDivElement>(null);
  const collageRef = useRef<HTMLDivElement>(null);
  const sceneGroupRef = useRef<HTMLDivElement>(null);
  const ghostLayerRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const photoWrapRef = useRef<HTMLDivElement>(null);
  const photoImgRef = useRef<HTMLImageElement>(null);
  const inkBandRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLAnchorElement>(null);
  const assemblyReadoutRef = useRef<HTMLSpanElement>(null);
  const counterWrapRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const readoutWrapRef = useRef<HTMLDivElement>(null);

  /** Shared mutable scene state — tweened by GSAP, read by the canvas. */
  const scene = useRef<ProgramsSceneState>({
    assembly: 0,
    particleAlpha: 0,
    horizon: 0,
    trackX: 0,
    dust: 0,
  });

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
  useEffect(() => {
    if (mode !== "horizontal") return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const statement = statementRef.current;
      const track = trackRef.current;
      const ghost = ghostRef.current;
      const ghostLayer = ghostLayerRef.current;
      const group = sceneGroupRef.current;
      const photoWrap = photoWrapRef.current;
      const photoImg = photoImgRef.current;
      const band = inkBandRef.current;
      const intro = introRef.current;
      const firstCard = firstCardRef.current;
      const readout = assemblyReadoutRef.current;
      const counterWrap = counterWrapRef.current;
      const readoutWrap = readoutWrapRef.current;
      if (
        !statement ||
        !track ||
        !ghost ||
        !ghostLayer ||
        !group ||
        !photoWrap ||
        !photoImg ||
        !band ||
        !intro ||
        !firstCard ||
        !readout ||
        !counterWrap ||
        !readoutWrap
      )
        return;

      // Reset the shared scene state for a fresh run-through.
      scene.current.assembly = 0;
      scene.current.particleAlpha = 0;
      scene.current.trackX = 0;
      scene.current.dust = 0;
      scene.current.horizon = (window.innerHeight * WHITE_VH) / 100;

      // Distance the filmstrip must travel: its full width minus one screen.
      const distance = () => Math.max(1, track.scrollWidth - window.innerWidth);
      // The ghost word counter-scrolls slower (parallax).
      const ghostDistance = () =>
        Math.max(0, ghost.scrollWidth - window.innerWidth * 0.5);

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
            scene.current.trackX = -distance() * dProg;

            // "NN / 10 — kicker" readout: which faculty is centred now.
            if (progressRef.current && firstCard.offsetWidth > 0) {
              const centre = distance() * dProg + window.innerWidth / 2;
              const idx = Math.floor(
                (centre - intro.offsetWidth) / firstCard.offsetWidth,
              );
              const clamped = Math.min(
                FACULTIES.length,
                Math.max(1, idx + 1),
              );
              progressRef.current.textContent = String(clamped).padStart(2, "0");
            }
          },
        },
      });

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

      /* ---------- ACT A — the note turns into particles ----------
         The statement blurs out of focus while its collage pixelates
         in place (particleAlpha fades the dots in over the same rect),
         then the dots leave and lock onto the graduate. */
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
      tl.to(
        scene.current,
        { particleAlpha: 1, duration: 0.35, ease: "power1.out" },
        ACT.A + 0.08,
      );
      tl.fromTo(
        scene.current,
        { assembly: 0 },
        { assembly: 1, duration: 0.95, ease: "power1.inOut" },
        ACT.A + 0.1,
      ).fromTo(
        readout,
        { y: 10, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" },
        ACT.A + 0.05,
      );

      /* ---------- ACT B — crossfade + glide into place ---------- */
      tl.to(photoWrap, {
        x: () => -window.innerWidth * 0.22,
        duration: 0.9,
        ease: "power1.inOut",
      }, ACT.B);
      tl.to(photoImg, { autoAlpha: 1, duration: 0.5, ease: "none" }, ACT.B + 0.25);
      tl.to(
        scene.current,
        { particleAlpha: 0, duration: 0.5, ease: "power1.inOut" },
        ACT.B + 0.25,
      );
      tl.to(readout, {
        y: -12,
        autoAlpha: 0,
        duration: 0.35,
        ease: "power2.in",
      }, ACT.B + 0.65);

      /* ---------- ACT C — the zoom-out (90/10 → 50/50) ---------- */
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
      tl.to(group, {
        scale: 0.62,
        transformOrigin: "14% 100%",
        duration: 1,
        ease: "sine.inOut",
      }, ACT.C);
      // The figure climbs as the camera pulls back, to stand on the line.
      tl.fromTo(
        photoWrap,
        { y: 0 },
        {
          y: () => -window.innerHeight * 0.61,
          duration: 1,
          ease: "sine.inOut",
          immediateRender: false,
        },
        ACT.C,
      );
      // Un-hide the ghost word + readout only NOW — the pre-scene stays
      // quiet (white + dust only), the chapter announces itself on zoom.
      tl.fromTo(
        ghostLayer,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.45, ease: "none" },
        ACT.C + 0.3,
      );
      tl.fromTo(
        readoutWrap,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.3, ease: "none" },
        ACT.C + 0.45,
      );
      tl.to(scene.current, { dust: 0.5, duration: 1, ease: "none" }, ACT.C);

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
      tl.to(
        photoWrap,
        { x: () => -window.innerWidth * 0.3, ease: "none", duration: D_LEN },
        ACT.D,
      );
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
      tl.to(scene.current, { dust: 0, duration: 0.6 }, ACT.E + 0.2);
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

  /** Shared card innards — number, square chip, title, one-liner.
      `blur` (vertical stack) reveals the text with the project's
      word-by-word BlurReveal; desktop cards blur in via data-cardpart. */
  const cardBody = (f: Faculty, i: number, blur = false) => (
    <>
      <span
        data-cardpart
        className="font-body text-[11px] tracking-[0.3em] text-white/35"
      >
        {String(i + 1).padStart(2, "0")}
      </span>
      <span
        data-cardpart
        className="grid aspect-square w-14 shrink-0 place-items-center border border-white/25 text-white/70 transition-colors duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-white"
      >
        <f.Icon size={22} strokeWidth={1.5} />
      </span>
      {blur ? (
        <BlurReveal
          as="h3"
          className="font-heading text-2xl leading-tight font-bold uppercase text-white"
          stagger={0.05}
        >
          {tNav(f.labelKey)}
        </BlurReveal>
      ) : (
        <h3
          data-cardpart
          className="font-heading text-2xl leading-tight font-bold uppercase text-white"
        >
          {tNav(f.labelKey)}
        </h3>
      )}
      {blur ? (
        <BlurReveal
          className="font-body max-w-[34ch] text-sm leading-relaxed text-white/55"
          stagger={0.02}
        >
          {t(`cards.${f.slug}`)}
        </BlurReveal>
      ) : (
        <p
          data-cardpart
          className="font-body max-w-[34ch] text-sm leading-relaxed text-white/55"
        >
          {t(`cards.${f.slug}`)}
        </p>
      )}
    </>
  );

  const buttons = (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Button
        variant="solid"
        tone="white"
        radius="full"
        size="lg"
        href={`/${locale}/programs`}
        icon={<ArrowUpRight size={18} />}
      >
        {t("cta")}
      </Button>
      <Button
        variant="outline"
        tone="white"
        radius="full"
        size="lg"
        href={`/${locale}/apply`}
      >
        {tCommon("apply")}
      </Button>
    </div>
  );

  /* Mosaic board renderer — tiles reveal with the Impact mosaic's
      scale-up stagger (skipped under reduced motion). */
  const statementMosaic = (cols: number, rows: number) =>
    statementTiles(cols, rows).map((tile, i) => (
      <motion.div
        key={`statement-${i}`}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-8% 0px" }}
        transition={{
          duration: 0.6,
          delay: 0.15 + Math.min(i, 40) * 0.035,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`relative aspect-square overflow-hidden ${
          tile.kind === "block" ? tile.cls : "bg-primary/[0.06]"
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
          tiles + palette blocks (Impact pin-board DNA) — on desktop
          it is also the particle layer's starting rect (collageRef). ---- */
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

        {/* <div data-vanim className="mt-8">
          <Button
            variant="solid"
            tone="primary"
            radius="lg"
            size="lg"
            href={`/${locale}/apply`}
            icon={<ArrowUpRight size={18} />}
          >
            {tCommon("apply")}
          </Button>
        </div> */}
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

  /* ==================================================================== */
  /* DESKTOP — pinned 5-act chapter                                        */
  /* ==================================================================== */
  if (mode === "horizontal") {
    return (
      <section
        ref={sectionRef}
        className="relative h-screen overflow-hidden bg-white"
      >
        {/* Readout — hidden until the zoom-out (act C). "00" during the
            pre-scene, "NN / 10" once the strip runs. */}
        <div
          ref={readoutWrapRef}
          className="absolute top-28 left-6 z-40 font-body text-[11px] tracking-[0.3em] text-ink/45 uppercase lg:left-10"
          style={{ visibility: "hidden" }}
        >
          <span ref={assemblyReadoutRef} className="inline-block will-change-transform">
            00
          </span>
          <div
            ref={counterWrapRef}
            className="absolute top-0 left-0 whitespace-nowrap will-change-transform"
          >
            <span ref={progressRef}>01</span>
            <span>
              {" / "}
              {String(FACULTIES.length).padStart(2, "0")} — {t("kicker")}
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
            {t("title")}
          </div>
        </div>

        {/* Particle canvas — assembly + dust (draws over the ghost) */}
        <ProgramsParticles
          scene={scene}
          imgRef={photoImgRef}
          collageRef={collageRef}
          className="absolute inset-0 z-10"
        />

        {/* The graduate — assembled from particles, then the real cutout */}
        <div
          ref={sceneGroupRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 will-change-transform"
        >
          <div
            ref={photoWrapRef}
            className="absolute inset-x-0 flex justify-center will-change-transform"
            style={{ top: "36vh" }}
          >
            <Image
              ref={photoImgRef}
              src="/images/hero-image.png"
              alt={t("imageAlt")}
              width={1344}
              height={1170}
              className="h-[54vh] w-auto select-none"
              style={{ opacity: 0, visibility: "hidden" }}
            />
          </div>
        </div>

        {/* Statement — the Jafan note, pre-scene (90% white / 10% ink).
            Dissolves into particles in act A. */}
        <div
          ref={statementRef}
          className="absolute inset-x-0 top-0 z-[25] flex h-[86vh] items-center overflow-hidden px-[6vw] pt-24"
        >
          {statementBody}
        </div>

        {/* Ink band — 10vh pre-scene horizon → 50vh stage → full ink */}
        <div
          ref={inkBandRef}
          data-navbar="black"
          className="absolute inset-x-0 bottom-0 z-30 bg-ink"
          style={{ height: `${100 - WHITE_VH}vh` }}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-white/10" />

          {/* Filmstrip — intro panel → faculties → closing panel */}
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

            {/* ---- One card per faculty ---- */}
            {FACULTIES.map((f, i) => (
              <Link
                key={f.slug}
                ref={i === 0 ? firstCardRef : undefined}
                href={`/${locale}/programs/${f.slug}`}
                data-chapter-reveal
                className="group relative flex h-full w-[26vw] min-w-[300px] shrink-0 flex-col justify-center gap-5 border-l border-white/15 px-8 transition-colors duration-300 hover:bg-white/[0.04] focus-visible:bg-white/[0.04]"
              >
                {cardBody(f, i)}
              </Link>
            ))}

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
              <div data-cardpart>{buttons}</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ==================================================================== */
  /* MOBILE / reduced-motion — vertical stack (the reference's phone flow) */
  /* ==================================================================== */
  return (
    <section ref={sectionRef} className="relative bg-white">
      {/* ---- Statement — the Jafan note (part of this section) ---- */}
      <div className="px-6 pt-28 pb-16 lg:px-12">
        {statementBody}
      </div>

      {/* ---- Ink panel: headline, lead, CTA, stacked faculties ---- */}
      <div
        className="relative z-0 bg-ink px-6 pt-24 pb-20"
        data-navbar="black"
      >
        <h2
          data-vanim
          className="font-heading text-[clamp(2rem,9vw,3.25rem)] leading-[0.95] font-extrabold tracking-tight uppercase"
        >
          <span className="block text-white/30">
            <BlurReveal as="span" stagger={0.07} blur={14}>
              {t("headlineTop")}
            </BlurReveal>
          </span>
          <span className="block text-white">
            <BlurReveal as="span" delay={0.25} stagger={0.07} blur={14}>
              {t("headlineBottom")}
            </BlurReveal>
          </span>
        </h2>

        <div className="mt-6 flex max-w-lg flex-col gap-4">
          <BlurReveal className="font-body text-sm leading-relaxed text-white/55 md:text-base">
            {t("lead")}
          </BlurReveal>
          <BlurReveal
            className="font-body text-sm leading-relaxed text-white/85 md:text-base"
            delay={0.2}
          >
            {t("leadStrong")}
          </BlurReveal>
        </div>

        <div data-vanim className="mt-8">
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

        <div className="mt-14 flex flex-col">
          {FACULTIES.map((f, i) => (
            <Link
              key={f.slug}
              data-vanim
              href={`/${locale}/programs/${f.slug}`}
              className="group flex flex-col gap-4 border-t border-white/15 py-8 transition-colors duration-300 hover:bg-white/[0.03]"
            >
              {cardBody(f, i, true)}
            </Link>
          ))}
        </div>

        <div data-vanim className="mt-12 border-t border-white/15 pt-12">
          {buttons}
        </div>
      </div>
    </section>
  );
}
