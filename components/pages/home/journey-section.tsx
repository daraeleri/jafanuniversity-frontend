"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import Container from "@/components/container";
import { BlurReveal } from "@/components/ui/BlurReveal";
import { Button } from "@/components/ui/Button";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * JourneySection — "From first click to final degree".
 * ---------------------------------------------------------------------
 * Primary-blue chapter after Programs (United Carriers' "reliability at
 * every milestone" idea, in the Bee-to-Green habit of one calm number
 * per step). Desktop: the headline + CTAs are sticky on the left while
 * the four milestones scroll past on the right, each a ledger row with
 * a giant numeral. Mobile: a single column. A mosaic strip along the
 * top edge carries the section's signature.
 */

const EASE = [0.16, 1, 0.3, 1] as const;
const STEPS = ["apply", "review", "study", "graduate"] as const;

function EdgeMosaic() {
  const cols = 24;
  return (
    <div aria-hidden="true" className="pointer-events-none grid grid-cols-12 md:grid-cols-24">
      {Array.from({ length: cols }, (_, i) => {
        const v = mosaicRand(40, i);
        return (
          <span
            key={i}
            className={`aspect-square ${
              v < 0.25 ? "bg-white/20" : v < 0.4 ? "bg-white/8" : v < 0.48 ? "bg-white" : ""
            } ${i >= 12 ? "hidden md:block" : ""}`}
          />
        );
      })}
    </div>
  );
}

export default function JourneySection({ locale }: { locale: string }) {
  const t = useTranslations("home.journey");
  const reduceMotion = useReducedMotion();

  return (
    <section data-navbar="black" className="relative overflow-hidden bg-primary text-white">
      <EdgeMosaic />

      <Container className="grid gap-14 py-20 lg:grid-cols-12 lg:gap-20 lg:py-32">
        {/* Sticky intro */}
        <div className="lg:col-span-5">
          <div className="flex flex-col gap-8 lg:sticky lg:top-32">
            <BlurReveal
              as="span"
              className="font-body text-xs font-medium tracking-[0.25em] text-white/60 uppercase"
              stagger={0.07}
              duration={0.5}
              blur={5}
            >
              {t("kicker")}
            </BlurReveal>
            <h2 className="font-heading text-[clamp(2.5rem,5.5vw,5rem)] leading-[0.95] font-extrabold tracking-tight uppercase">
              <BlurReveal as="span" className="block" stagger={0.1} duration={0.85} blur={16}>
                {t("headlineTop")}
              </BlurReveal>
              <BlurReveal
                as="span"
                className="block text-white/45"
                delay={0.3}
                stagger={0.1}
                duration={0.85}
                blur={16}
              >
                {t("headlineBottom")}
              </BlurReveal>
            </h2>
            <BlurReveal
              className="font-body max-w-md text-lg leading-relaxed text-white/80"
              stagger={0.022}
              duration={0.6}
              blur={8}
            >
              {t("lead")}
            </BlurReveal>
            <div className="flex flex-wrap items-center gap-5">
              <Button
                variant="solid"
                tone="white"
                radius="full"
                size="lg"
                href={`/${locale}/apply`}
                icon={<ArrowUpRight size={18} />}
              >
                {t("cta")}
              </Button>
              <Link
                href={`/${locale}/verify`}
                className="font-heading text-sm font-medium tracking-wide uppercase underline decoration-white/40 underline-offset-8 transition-colors hover:decoration-white"
              >
                {t("verify")}
              </Link>
            </div>
          </div>
        </div>

        {/* Milestones */}
        <ol className="lg:col-span-7">
          {STEPS.map((step, i) => {
            const chips = t.raw(`steps.${step}.chips`) as string[];
            return (
              <motion.li
                key={step}
                initial={reduceMotion ? false : { opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.8, ease: EASE }}
                className="group relative grid grid-cols-[6rem_1fr] md:grid-cols-[7.5rem_1fr] lg:grid-cols-[10rem_1fr] gap-x-6 gap-y-3 border-t border-white/25 py-10 first:border-t-0 first:pt-0 sm:gap-x-10 lg:py-14"
              >
                <span className="font-heading row-span-3 text-[clamp(3.5rem,6.5vw,6.5rem)] leading-[0.8] font-extrabold tracking-tight text-white/25 tabular-nums transition-colors duration-500 group-hover:text-white">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-heading text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-bold uppercase">
                  {t(`steps.${step}.title`)}
                </h3>
                <p className="font-body max-w-xl text-base leading-relaxed text-white/75">
                  {t(`steps.${step}.body`)}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <li
                      key={c}
                      className="font-body border border-white/30 px-3 py-1 text-[0.7rem] tracking-[0.15em] uppercase"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </motion.li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
