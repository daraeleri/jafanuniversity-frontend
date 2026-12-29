"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import { BlurReveal } from "@/components/ui/BlurReveal";
import { Button } from "@/components/ui/Button";
import Container from "@/components/container";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * ImpactSection — the split "pin board" section right after the hero.
 * ---------------------------------------------------------------------
 * Desktop (lg+): a two-column grid. The LEFT column is `sticky top-0`
 * with `h-screen` — the image and the giant two-tone headline are
 * grouped together (NOT spread apart) and sit centred in the viewport,
 * while the RIGHT column (kicker, lead copy, CTA, then the stats
 * ledger) scrolls past it.
 * Mobile: a single column — image + headline on top, copy and stats
 * stacked below in normal flow.
 *
 * Stats count up fast from 0 the first time they enter the viewport.
 *
 * NOTE: intentionally NO `data-navbar="black"` here — this section is
 * white; that attribute would wrongly flip the navbar to ink while it
 * scrolls under the bar.
 */

const COUNT_DURATION = 1000; // ms — fast, decisive count-up

/**
 * Mosaic — the collage of squares painted over the photo (echoes the
 * reference design, but in our palette): solid `primary` / `ink`
 * blocks, translucent tints that duotone the image beneath, and clear
 * cells that leave the photo showing.
 *
 * The grid is BOTTOM-anchored and the pattern is built bottom-up, so
 * the rows behind the giant headline (the last two) only ever get
 * light tints — on any screen size the visible window just slides
 * over this fixed pattern and extra rows overflow upward, clipped by
 * the card. Every cell is `aspect-square`, so the tiles stay perfect
 * squares at every breakpoint.
 */
function mosaicCells(cols: number, rows: number): string[] {
  const cells: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = mosaicRand(r, c);
      const fromBottom = rows - 1 - r;
      if (fromBottom === 0) {
        // Directly behind the headline — keep it airy (very light
        // tints only, so ink text stays readable over them).
        cells.push(v < 0.55 ? "bg-primary/10" : v < 0.85 ? "bg-ink/10" : "");
      } else if (fromBottom === 1) {
        // Safety band under the headline's second line.
        cells.push(v < 0.4 ? "bg-primary/15" : v < 0.65 ? "bg-ink/10" : "");
      } else if (v < 0.18) {
        // ~68% of tiles below the band get a block: bold like the
        // reference, but only the solids hide the photo — the tint
        // tiers duotone it. Lower/raise these thresholds to dial
        // coverage up or down.
        cells.push("bg-primary");
      } else if (v < 0.28) {
        cells.push("bg-ink");
      } else if (v < 0.44) {
        cells.push("bg-primary/40");
      } else if (v < 0.55) {
        cells.push("bg-ink/25");
      } else if (v < 0.68) {
        cells.push("bg-primary/20");
      } else {
        cells.push("");
      }
    }
  }
  return cells;
}

/** Rows rendered per overlay — generous so the grid always reaches
 *  the top of the card; surplus rows overflow and get clipped. */
const MOSAIC_ROWS = 12;

/** Split "12,500" / "12 500" / "98%" into affixes + a plain integer. */
function parseStat(value: string) {
  const match = value.match(/^([^\d]*)([\d.,\u202f\u00a0 ]+)(.*)$/);
  if (!match) return null;
  const target = parseInt(match[2].replace(/\D/g, ""), 10);
  if (!Number.isFinite(target)) return null;
  return { prefix: match[1], suffix: match[3], target };
}

/** Number that counts up from 0 the first time it scrolls into view. */
function CountUp({ value, locale }: { value: string; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();
  const parsed = useMemo(() => parseStat(value), [value]);
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US"),
    [locale],
  );

  // null = not started yet → render the real value (SSR / no-JS friendly).
  const [display, setDisplay] = useState<number | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!inView || startedRef.current || !parsed) return;
    startedRef.current = true;

    if (reduceMotion) return; // keep the final value, no animation

    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / COUNT_DURATION);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p); // easeOutExpo
      // First frame: p≈0 → effectively resets to 0 (row is still
      // faded out by its own reveal, so there is no visible flash).
      setDisplay(Math.round(parsed.target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, parsed, reduceMotion]);

  if (!parsed) return <span ref={ref}>{value}</span>;

  const shown = display ?? parsed.target;
  return (
    <span ref={ref}>
      {parsed.prefix}
      {formatter.format(shown)}
      {parsed.suffix}
    </span>
  );
}

/** One ledger row: hairline, giant counting number, label. */
function StatRow({
  value,
  label,
  locale,
  index,
}: {
  value: string;
  label: string;
  locale: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="group relative border-t border-ink/15 pt-6"
    >
      {/* Hairline that draws in primary on hover — ledger rule */}
      <span className="absolute -top-px left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-700 ease-out group-hover:scale-x-100" />
      <span className="font-body absolute top-6 right-0 text-xs tabular-nums tracking-[0.2em] text-ink/35">
        {String(index + 1).padStart(2, "0")}
      </span>
      <p className="font-heading text-6xl leading-none font-extrabold tracking-tight text-ink tabular-nums transition-colors duration-500 group-hover:text-primary sm:text-7xl lg:text-8xl xl:text-[7.5rem]">
        <CountUp value={value} locale={locale} />
      </p>
      {/* Label follows the count-up: the number lands in ~1s, so the
          label's wave (delay 0.35) resolves just behind it. */}
      <BlurReveal
        className="font-body mt-4 w-full text-md font-medium leading-snug text-ink/60"
        stagger={0.03}
        delay={0.35}
        duration={0.55}
        blur={6}
      >
        {label}
      </BlurReveal>
    </motion.div>
  );
}

export default function ImpactSection({ locale }: { locale: string }) {
  const t = useTranslations("home.impact");
  const reduceMotion = useReducedMotion();

  const stats = [
    { value: t("stats.students.value"), label: t("stats.students.label") },
    { value: t("stats.programs.value"), label: t("stats.programs.label") },
    { value: t("stats.faculty.value"), label: t("stats.faculty.label") },
    { value: t("stats.graduates.value"), label: t("stats.graduates.label") },
  ];

  return (
    <section className="relative bg-white">
      {/* lg+ : grid with a pinned left rail.
          Below lg: single column — left content first, right content after. */}
      <Container className="flex flex-col gap-16 py-20 lg:flex-row lg:gap-24 lg:py-0">
        {/* ================= LEFT — pinned rail =================
            Image + headline travel together as ONE group, centred
            vertically in the pinned viewport (never justify-between). */}          
          <div className="flex flex-col w-full justify-center gap-10 lg:w-3/2 lg:sticky lg:top-0 lg:h-screen lg:gap-14 lg:py-24">

            <div className="relative w-full min-h-[400px] lg:min-h-screen flex flex-col bg-white overflow-hidden">
              <motion.div
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-8% 0px" }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="w-full absolute inset-0 flex justify-center items-start lg:items-center"
              >
                <Image
                  src="/images/hero-image.png"
                  alt={t("imageAlt")}
                  width={1344}
                  height={1170}
                  className=""
                />
              </motion.div>

              <div className="absolute inset-0 bg-linear-to-t from-white via-white/20 to-transparent" />

              {/* Academic plate caption — like a figure legend */}
              <motion.p
                initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="font-body absolute top-4 left-2 z-2 flex max-w-[85%] items-center gap-3 bg-white/85 py-1 pr-2 text-[0.65rem] tracking-[0.2em] text-ink/60 uppercase sm:text-xs"
              >
                <span className="h-px w-8 bg-primary" />
                {t("imageCaption")}
              </motion.p>

              {/* Mosaic — bottom-anchored grid of PERFECT squares (every
                  cell is aspect-square, so tile size = column width)
                  painted over the photo, above the fade so the colours
                  stay crisp; headline sits above this at z-2.
                  Two overlays: a finer 6-col collage below lg, a 4-col
                  one on desktop — both share the same bottom-up pattern. */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-1 grid grid-cols-6 lg:hidden">
                {mosaicCells(6, MOSAIC_ROWS).map((cls, i) => (
                  <motion.div
                    key={`sm-${i}`}
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: "-8% 0px" }}
                    transition={{
                      duration: 0.6,
                      delay: 0.15 + Math.min(i, 40) * 0.035,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`aspect-square ${cls}`}
                  />
                ))}
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-1 hidden grid-cols-4 lg:grid">
                {mosaicCells(4, MOSAIC_ROWS).map((cls, i) => (
                  <motion.div
                    key={`lg-${i}`}
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: "-8% 0px" }}
                    transition={{
                      duration: 0.6,
                      delay: 0.15 + Math.min(i, 40) * 0.035,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`aspect-square ${cls}`}
                  />
                ))}
              </div>

              {/* Giant two-tone headline — grey lead-in, ink punchline.
                  Strongest blur in the section (scaled to display size),
                  deliberate word cadence; line 2 waits for line 1 to
                  sweep most of the way so the wave cascades downward.
                  It rides on its own bottom-anchored white scrim: the
                  wrapper hugs the text block (bottom-0, auto height) and
                  fades out just above the top line, so whichever mosaic
                  tile sits behind — even a solid ink one — the copy is
                  always on near-white on every screen size. */}
              <div className="absolute inset-x-0 bottom-0 z-2 bg-gradient-to-t from-white from-70% via-white/95 to-transparent">
                <h2 className="px-2 font-heading text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.95] font-extrabold tracking-tight uppercase">
                  <BlurReveal
                    as="span"
                    className="block text-ink"
                    delay={0.05}
                    stagger={0.1}
                    duration={0.85}
                    blur={16}
                  >
                    {t("headlineTop")}
                  </BlurReveal>
                  <BlurReveal
                    as="span"
                    className="block text-ink"
                    delay={0.35}
                    stagger={0.1}
                    duration={0.85}
                    blur={16}
                  >
                    {t("headlineBottom")}
                  </BlurReveal>
                </h2>
              </div>
            </div>


          </div>

        {/* ================= RIGHT — scrolling rail ================= */}
        <div className="flex flex-col gap-10 lg:min-h-screen lg:gap-14 lg:py-24">
          {/* Kicker — right-aligned like the reference. Small text →
              light blur, fast so it is legible early. */}
          <BlurReveal
            as="span"
            className="font-body text-xs font-medium tracking-[0.25em] text-ink/50 uppercase before:mr-3 before:inline-block before:size-2 before:bg-primary before:align-middle lg:text-right"
            stagger={0.07}
            duration={0.5}
            blur={5}
          >
            {t("kicker")}
          </BlurReveal>

          {/* Lead copy — justified, word-by-word blur reveal. Tight
              stagger keeps the wave continuous across each line;
              para 2 starts as para 1 is ~halfway resolved. */}
          <div className="flex flex-col gap-6">
            <BlurReveal
              className="font-body text-lg leading-relaxed text-ink/80 text-pretty md:text-xl"
              stagger={0.022}
              delay={0.1}
              duration={0.6}
              blur={8}
            >
              {t("lead")}
            </BlurReveal>
            <BlurReveal
              className="font-body text-lg leading-relaxed text-ink text-pretty md:text-xl"
              stagger={0.022}
              delay={0.35}
              duration={0.6}
              blur={8}
            >
              {t("leadStrong")}
            </BlurReveal>
          </div>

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

          {/* Stats ledger — grows the right column so the left rail pins */}
          <div className="mt-6 lg:mt-auto">
            <p className="font-body mb-2 text-[0.7rem] tracking-[0.25em] text-primary uppercase">
              {t("index")}
            </p>
            <BlurReveal
              className="font-body mb-6 text-sm text-ink/60"
              stagger={0.04}
              duration={0.55}
              blur={6}
            >
              {t("statsCaption")}
            </BlurReveal>
            <div className="flex flex-col gap-12">
              {stats.map((s, i) => (
                <StatRow
                  key={s.label}
                  index={i}
                  value={s.value}
                  label={s.label}
                  locale={locale}
                />
              ))}
            </div>
            <div className="border-t border-ink/15 mt-12" />
          </div>
        </div>
      </Container>
    </section>
  );
}
