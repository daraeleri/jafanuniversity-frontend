import { getTranslations, setRequestLocale } from "next-intl/server";

import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import Container from "@/components/container";
import ImpactSection from "@/components/pages/home/impact-section";
import ProgramsSection from "@/components/pages/home/programs-section";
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
        <Container className="relative z-10 flex w-full flex-col justify-center py-24 lg:py-0">
          <div className="text-white lg:ml-auto lg:w-[52%] lg:max-w-[640px] xl:w-[48%]">
            <h1 className="font-heading text-4xl leading-[1.05] font-bold tracking-tight [text-shadow:0_2px_28px_rgba(24,24,24,0.9)] lg:[text-shadow:0_2px_28px_rgba(24,24,24,0.65)] sm:text-5xl md:text-6xl lg:text-7xl">
              {t("hero.title")}
            </h1>

            <p className="font-body mt-5 max-w-md text-sm leading-relaxed text-white/85 [text-shadow:0_1px_14px_rgba(24,24,24,0.95)] md:text-base lg:text-white/60">
              {t("hero.subtitle")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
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
      </section>

      {/* =========== IMPACT SECTION ========== */}
      <ImpactSection locale={locale} />

      {/* =========== PROGRAMS SECTION — horizontal filmstrip ========== */}
      <ProgramsSection locale={locale} />

      {/*  */}
    </>
  );
}
