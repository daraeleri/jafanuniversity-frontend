import { getTranslations, setRequestLocale } from "next-intl/server";

import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Container from "@/components/container";
import ImpactSection from "@/components/pages/home/impact-section";
import ProgramsSection from "@/components/pages/home/programs-section";
import JourneySection from "@/components/pages/home/journey-section";
import ParticleGlobe from "@/components/particle-globe";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <>
      {/* =========== HERO SECTION ========== */}
      <section
        data-navbar="black"
        className="relative flex min-h-[100vh] overflow-hidden bg-ink"
      >
        {/* -------------------------------------------------------------- */}
        {/* Backdrop — starfield + auto-rotating particle earth.            */}
        {/* Left on desktop (text sits right), centred BEHIND the copy      */}
        {/* on mobile.                                                      */}
        {/* -------------------------------------------------------------- */}
        <ParticleGlobe className="absolute inset-0 z-0" />

        {/* Mobile only — the globe sits BEHIND the copy, so an ink scrim
            + soft gradient sit over it to keep the text readable and the
            colours from blending into the particle field. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-ink/55 lg:hidden"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-ink via-ink/70 to-ink/20 lg:hidden"
        />

        {/* -------------------------------------------------------------- */}
        {/* Copy — right column from lg up, over the globe below lg.         */}
        {/* -------------------------------------------------------------- */}
        <Container className="relative z-10 flex w-full flex-col justify-center pt-24 pb-44 lg:py-0">
          <div className="text-white lg:ml-auto lg:w-[52%] lg:max-w-[640px] xl:w-[48%]">
            {/* Eyebrow — small label above the headline */}
            <p
              className="hero-rise font-body mb-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-white/70"
              style={{ "--d": "0s" } as React.CSSProperties}
            >
              <span aria-hidden="true" className="grid h-3 w-3 grid-cols-2 gap-px">
                <span className="bg-primary" />
                <span className="bg-white" />
                <span className="bg-white/30" />
                <span className="bg-primary/60" />
              </span>
              {t("hero.eyebrow")}
            </p>
            <h1 style={{ "--d": "0.08s" } as React.CSSProperties} className="hero-rise font-heading text-4xl leading-[1.05] font-bold tracking-tight [text-shadow:0_2px_28px_rgba(24,24,24,0.9)] lg:[text-shadow:0_2px_28px_rgba(24,24,24,0.65)] sm:text-5xl md:text-6xl lg:text-7xl">
              {t("hero.title")}
            </h1>

            <p style={{ "--d": "0.18s" } as React.CSSProperties} className="hero-rise font-body mt-5 max-w-md text-sm leading-relaxed text-white/85 [text-shadow:0_1px_14px_rgba(24,24,24,0.95)] md:text-base lg:text-white/60">
              {t("hero.subtitle")}
            </p>

            <div
              style={{ "--d": "0.28s" } as React.CSSProperties}
              className="hero-rise mt-8 flex flex-wrap items-center gap-4"
            >
              <Button
                variant="solid"
                tone="white"
                radius="full"
                size="lg"
                href={`/${locale}/programs`}
                icon={<ArrowUpRight size={18} />}
              >
                {t("hero.ctaPrimary")}
              </Button>

              <Button
                variant="outline"
                tone="white"
                radius="full"
                size="lg"
                href={`/${locale}/about`}
              >
                {t("hero.ctaSecondary")}
              </Button>
            </div>
          </div>
        </Container>

        {/* Stat strip — three figures on hairlines (United Carriers-style) */}
        <div
          style={{ "--d": "0.4s" } as React.CSSProperties}
          className="hero-rise absolute inset-x-0 bottom-0 z-10"
        >
          <Container>
            <dl className="grid grid-cols-3 border-t border-white/15">
              {(
                t.raw("hero.stats") as { value: string; label: string }[]
              ).map((stat, i) => (
                <div
                  key={stat.label}
                  className={`py-5 md:py-7 ${i > 0 ? "border-l border-white/15 pl-4 md:pl-8" : ""}`}
                >
                  <dd className="font-heading text-2xl font-bold tracking-tight text-white md:text-5xl">
                    {stat.value}
                  </dd>
                  <dt className="font-body mt-1 text-[11px] leading-snug text-white/55 md:text-sm">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </Container>
        </div>
      </section>

      {/* =========== IMPACT SECTION ========== */}
      <ImpactSection locale={locale} />

      {/* =========== PROGRAMS SECTION — horizontal filmstrip ========== */}
      <ProgramsSection locale={locale} />

      {/* =========== JOURNEY SECTION ========== */}
      <JourneySection locale={locale} />
    </>
  );
}
