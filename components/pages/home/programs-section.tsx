"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import Container from "@/components/container";
import { BlurReveal } from "@/components/ui/BlurReveal";
import { Button } from "@/components/ui/Button";
import { MosaicReveal } from "@/components/ui/MosaicReveal";

/**
 * ProgramsSection — the course catalogue.
 * ---------------------------------------------------------------------
 * A registrar-style index of the five degree levels. Hover / focus /
 * tap a row and the ink "plate" beside it changes: the mosaic dissolves
 * to reveal that level's figure, its blurb and the facts that matter
 * (duration, credits, format). On small screens the plate folds into
 * the row itself as an accordion. No scroll-jacking, no pinning.
 */

const EASE = [0.16, 1, 0.3, 1] as const;

const LEVELS = [
  { slug: "certificate", img: "studentOnDesk", credits: null },
  { slug: "diploma", img: "peopleTogether", credits: null },
  { slug: "bachelor", img: "equipped", credits: 180 },
  { slug: "masters", img: "serve", credits: 120 },
  { slug: "doctorate", img: "graduation", credits: 180 },
] as const;

type Level = (typeof LEVELS)[number];

function Facts({ level }: { level: Level }) {
  const t = useTranslations("home.programs");
  const rows: [string, string][] = [
    [t("catalogue.duration"), t(`levels.${level.slug}.duration`)],
    ...(level.credits
      ? ([[t("catalogue.credits"), String(level.credits)]] as [string, string][])
      : []),
    [t("catalogue.format"), t("catalogue.formatValue")],
  ];
  return (
    <dl className="grid grid-cols-3 gap-4 border-t border-current/20 pt-5">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="font-body text-[0.65rem] tracking-[0.2em] uppercase opacity-60">
            {k}
          </dt>
          <dd className="font-heading mt-1 text-lg leading-tight font-medium">
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* Scroll choreography: first INTRO of the progress the plate grows from a
   small ink square to full size; the remaining span is split evenly across
   the five levels. */
const INTRO = 0.14;

function PinnedCatalogue({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // Progress is measured live from the element's rect (not cached
  // offsets), so late layout shifts — fonts, images — can't skew it.
  const scrollYProgress = useMotionValue(0);
  useEffect(() => {
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const track = el.offsetHeight - window.innerHeight;
      const { top } = el.getBoundingClientRect();
      scrollYProgress.set(Math.min(1, Math.max(0, -top / track)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scrollYProgress]);
  const plateScale = useTransform(scrollYProgress, [0, INTRO], [reduceMotion ? 1 : 0.5, 1]);
  const plateOpacity = useTransform(scrollYProgress, [0, INTRO * 0.6], [reduceMotion ? 1 : 0.2, 1]);
  const barScale = useTransform(scrollYProgress, [INTRO, 1], [0, 1]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const p = Math.min(0.999, Math.max(0, (v - INTRO) / (1 - INTRO)));
    setActive(Math.floor(p * LEVELS.length));
  });

  const jumpTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const track = el.offsetHeight - window.innerHeight;
    const progress = INTRO + ((i + 0.5) / LEVELS.length) * (1 - INTRO);
    window.scrollTo({ top: el.offsetTop + progress * track, behavior: "smooth" });
  };

  const current = LEVELS[active];

  return (
    <div ref={ref} className="relative mt-16 hidden lg:block" style={{ height: "520vh" }}>
      <div className="sticky top-0 flex h-screen items-center pt-20">
        <Container className="w-full">
          <div className="grid grid-cols-12 items-center gap-16">
            <div className="col-span-7">
              <div className="font-body mb-3 flex items-center justify-between text-[0.7rem] tracking-[0.25em] text-ink/50 uppercase">
                <span>{t("catalogue.index")}</span>
                <span className="tabular-nums">
                  {String(active + 1).padStart(2, "0")} / 05
                </span>
              </div>
              <div className="relative">
                <motion.span
                  style={{ scaleY: barScale }}
                  className="absolute top-0 -left-5 h-full w-0.5 origin-top bg-primary"
                />
                <ol className="border-t border-ink">
                  {LEVELS.map((lv, i) => {
                    const on = i === active;
                    return (
                      <li key={lv.slug} className="border-b border-ink/15">
                        <button
                          type="button"
                          onClick={() => jumpTo(i)}
                          className="group flex w-full items-baseline gap-8 py-5 text-left outline-none focus-visible:bg-primary-50"
                        >
                          <span className="font-body w-8 text-sm tabular-nums text-ink/40">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span
                            className={`font-heading flex-1 text-[clamp(2rem,4vw,3.5rem)] leading-none font-extrabold tracking-tight uppercase transition-all duration-500 ${
                              on ? "translate-x-3 text-primary" : "text-ink/30 group-hover:text-ink/60"
                            }`}
                          >
                            {t(`levels.${lv.slug}.name`)}
                          </span>
                          <span className="font-body text-sm text-ink/60">
                            {t(`levels.${lv.slug}.duration`)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            <div className="col-span-5">
              <motion.div
                style={{ scale: plateScale, opacity: plateOpacity }}
                className="relative flex h-[68vh] max-h-[640px] flex-col justify-between overflow-hidden bg-ink p-8 text-white"
              >
                <div className="font-body flex items-center justify-between text-[0.7rem] tracking-[0.25em] text-white/50 uppercase">
                  <span>{t("catalogue.level")}</span>
                  <span className="tabular-nums">{String(active + 1).padStart(2, "0")} / 05</span>
                </div>
                <MosaicReveal
                  key={current.slug}
                  cols={8}
                  rows={6}
                  trigger="mount"
                  className="relative my-4 min-h-0 flex-1"
                >
                  <div className="relative h-full w-full">
                    <Image
                      src={`/images/silhouette/${current.img}.png`}
                      alt=""
                      fill
                      sizes="30vw"
                      className="object-contain invert"
                    />
                  </div>
                </MosaicReveal>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.slug}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="flex flex-col gap-5"
                  >
                    <p className="font-body text-base leading-relaxed text-white/80">
                      {t(`levels.${current.slug}.blurb`)}
                    </p>
                    <Facts level={current} />
                    <Link
                      href={`/${locale}/programs/${current.slug}`}
                      className="font-heading inline-flex items-center gap-2 self-start text-sm font-medium tracking-wide uppercase underline-offset-8 hover:underline"
                    >
                      {t("catalogue.explore")}
                      <ArrowUpRight size={16} />
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
}

export default function ProgramsSection({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  return (
    <section className="relative bg-white py-20 lg:py-32">
      <Container>
        {/* ---------- Header ---------- */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <BlurReveal
              as="span"
              className="font-body text-xs font-medium tracking-[0.25em] text-ink/50 uppercase"
              stagger={0.07}
              duration={0.5}
              blur={5}
            >
              {t("kicker")}
            </BlurReveal>
            <h2 className="font-heading mt-6 text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.95] font-extrabold tracking-tight text-ink uppercase">
              <BlurReveal as="span" className="block" stagger={0.1} duration={0.85} blur={16}>
                {t("headlineTop")}
              </BlurReveal>
              <BlurReveal
                as="span"
                className="block text-primary"
                delay={0.3}
                stagger={0.1}
                duration={0.85}
                blur={16}
              >
                {t("headlineBottom")}
              </BlurReveal>
            </h2>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5 lg:justify-end">
            <BlurReveal
              className="font-body text-lg leading-relaxed text-ink/80 md:text-xl"
              stagger={0.022}
              duration={0.6}
              blur={8}
            >
              {t("lead")}
            </BlurReveal>
            <div>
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
        </div>

        {/* ---------- Catalogue ---------- */}
        <div className="mt-16 grid gap-10 lg:hidden">
          {/* Index */}
          <div>
            <div className="font-body mb-3 flex items-center justify-between text-[0.7rem] tracking-[0.25em] text-ink/50 uppercase">
              <span>{t("catalogue.index")}</span>
              <span className="tabular-nums">05</span>
            </div>
            <ol className="border-t border-ink">
              {LEVELS.map((lv, i) => {
                const on = i === active;
                return (
                  <li key={lv.slug} className="border-b border-ink/15">
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => setActive(i)}
                      aria-expanded={on}
                      className="group relative flex w-full items-baseline gap-5 py-6 text-left outline-none focus-visible:bg-primary-50 sm:gap-8 lg:py-8"
                    >
                      <span
                        className={`absolute inset-y-0 left-0 w-1 origin-top bg-primary transition-transform duration-500 ${
                          on ? "scale-y-100" : "scale-y-0"
                        }`}
                      />
                      <span className="font-body w-8 pl-3 text-sm tabular-nums text-ink/40">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`font-heading flex-1 text-[clamp(2rem,4.5vw,3.75rem)] leading-none font-extrabold tracking-tight uppercase transition-all duration-500 ${
                          on ? "translate-x-2 text-primary" : "text-ink/35 group-hover:text-ink"
                        }`}
                      >
                        {t(`levels.${lv.slug}.name`)}
                      </span>
                      <span className="font-body text-sm text-ink/60">
                        {t(`levels.${lv.slug}.duration`)}
                      </span>
                    </button>

                    {/* Mobile accordion body */}
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div
                          key="body"
                          initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.5, ease: EASE }}
                          className="overflow-hidden lg:hidden"
                        >
                          <div className="mb-6 flex flex-col gap-6 bg-ink p-6 text-white">
                            <div className="relative mx-auto aspect-[4/3] w-full max-w-xs">
                              <Image
                                src={`/images/silhouette/${lv.img}.png`}
                                alt=""
                                fill
                                sizes="320px"
                                className="object-contain invert"
                              />
                            </div>
                            <p className="font-body text-base leading-relaxed text-white/80">
                              {t(`levels.${lv.slug}.blurb`)}
                            </p>
                            <Facts level={lv} />
                            <Link
                              href={`/${locale}/programs/${lv.slug}`}
                              className="font-heading inline-flex items-center gap-2 text-sm font-medium tracking-wide uppercase"
                            >
                              {t("catalogue.explore")}
                              <ArrowUpRight size={16} />
                            </Link>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Container>
      <PinnedCatalogue locale={locale} />
    </section>
  );
}
