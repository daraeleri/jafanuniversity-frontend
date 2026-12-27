"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useMotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import Container from "@/components/container";
import { BlurReveal } from "@/components/ui/BlurReveal";
import { Button } from "@/components/ui/Button";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * ProgramsSection — the course catalogue.
 * ---------------------------------------------------------------------
 * A registrar-style index of the five degree levels. Hover / focus /
 * tap a row and the ink "plate" beside it changes: the mosaic dissolves
 * to reveal that level's figure, its blurb and the facts that matter
 * (duration, credits, format). On small screens the plate folds into
 * the row itself as an accordion. No scroll-jacking, no pinning.
 */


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

/** Decorative corner mosaic — the section's signature, in white tints. */
function Tiles({ seed }: { seed: number }) {
  return (
    <div className="pointer-events-none absolute top-0 right-0 grid w-40 grid-cols-4 sm:w-52">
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

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Vertical scroll drives a horizontal run of level cards. The wrapper's
 * height is measured (viewport + horizontal distance) so one pixel of
 * scroll is one pixel of travel; progress is read live from the rect so
 * late layout shifts can't skew it.
 */
function HorizontalCatalogue({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const distRef = useRef(0);
  const [height, setHeight] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const x = useMotionValue(0);
  const progress = useMotionValue(0);

  useEffect(() => {
    const update = () => {
      const el = wrapRef.current;
      if (!el) return;
      const track = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = clamp01(-el.getBoundingClientRect().top / track);
      progress.set(p);
      x.set(-p * distRef.current);
      setActive(Math.min(LEVELS.length - 1, Math.floor(p * LEVELS.length)));
    };
    const measure = () => {
      const tr = trackRef.current;
      if (!tr) return;
      distRef.current = Math.max(0, tr.scrollWidth - window.innerWidth);
      setHeight(window.innerHeight + distRef.current);
      update();
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
    };
  }, [x, progress]);

  const cardH = "h-[calc(100svh-12rem)] min-h-[440px] max-h-[640px]";

  return (
    <div ref={wrapRef} className="relative mt-16" style={{ height: height ?? "420vh" }}>
      <div className="sticky top-0 flex h-svh flex-col justify-center gap-6 overflow-hidden pt-20">
        {/* Progress bar */}
        <div className="px-6 md:px-[4.5vw]">
          <div className="font-body mb-3 flex items-center justify-between text-[0.7rem] tracking-[0.25em] text-ink/60 uppercase">
            <span>{t("catalogue.index")}</span>
            <span className="tabular-nums">
              {String(active + 1).padStart(2, "0")} / {String(LEVELS.length).padStart(2, "0")}
              <span className="ml-4 hidden text-ink/40 sm:inline">{t("catalogue.scroll")} →</span>
            </span>
          </div>
          <div className="h-px w-full bg-ink/15">
            <motion.div style={{ scaleX: progress }} className="h-0.5 origin-left bg-primary" />
          </div>
        </div>

        <motion.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max gap-4 pr-6 pl-6 will-change-transform md:gap-6 md:pr-[4.5vw] md:pl-[4.5vw]"
        >
          {LEVELS.map((lv, i) => {
            const dark = i % 2 === 1;
            return (
              <article
                key={lv.slug}
                className={`relative flex w-[84vw] shrink-0 flex-col justify-between overflow-hidden p-6 text-white sm:w-[62vw] md:p-9 lg:w-[46vw] ${cardH} ${
                  dark ? "bg-ink" : "bg-primary"
                }`}
              >
                <Tiles seed={i * 3 + 1} />
                <div className="relative">
                  <span className="font-heading text-[clamp(3.5rem,9vw,7rem)] leading-none font-extrabold tracking-tight text-white/90 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="pointer-events-none relative my-3 min-h-0 flex-1">
                  <Image
                    src={`/images/silhouette/${lv.img}.png`}
                    alt=""
                    fill
                    sizes="30vw"
                    className="object-contain object-right invert opacity-90"
                  />
                </div>
                <div className="relative flex flex-col gap-4">
                  <h3 className="font-heading text-[clamp(2.25rem,5vw,4.25rem)] leading-[0.95] font-extrabold tracking-tight uppercase">
                    {t(`levels.${lv.slug}.name`)}
                  </h3>
                  <p className="font-body max-w-md text-sm leading-relaxed text-white/80 md:text-base">
                    {t(`levels.${lv.slug}.blurb`)}
                  </p>
                  <Facts level={lv} />
                  <Link
                    href={`/${locale}/programs/${lv.slug}`}
                    className="font-heading inline-flex items-center gap-2 self-start text-sm font-medium tracking-wide uppercase underline-offset-8 hover:underline"
                  >
                    {t("catalogue.explore")}
                    <ArrowUpRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}

          {/* Closing slot */}
          <div
            className={`flex w-[70vw] shrink-0 flex-col items-start justify-end gap-6 border border-ink/15 p-6 sm:w-[40vw] md:p-9 lg:w-[30vw] ${cardH}`}
          >
            <p className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[0.95] font-extrabold tracking-tight text-ink uppercase">
              {t("headlineBottom")}
            </p>
            <Button
              variant="solid"
              tone="primary"
              radius="full"
              size="lg"
              href={`/${locale}/programs`}
              icon={<ArrowUpRight size={18} />}
            >
              {t("cta")}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function ProgramsSection({ locale }: { locale: string }) {
  const t = useTranslations("home.programs");

  return (
    <section className="relative bg-white pt-20 lg:pt-32">
      <Container>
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
          </div>
        </div>
      </Container>
      <HorizontalCatalogue locale={locale} />
    </section>
  );
}
