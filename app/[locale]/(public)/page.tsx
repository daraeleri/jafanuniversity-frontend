import { getTranslations, setRequestLocale } from "next-intl/server";

import ImpactSection from "@/components/pages/home/impact-section";
import ProgramsSection from "@/components/pages/home/programs-section";
import HeroBento from "@/components/pages/home/hero-bento";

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
      {/* =========== HERO SECTION — bento board ========== */}
      <HeroBento
        locale={locale}
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        subtitle={t("hero.subtitle")}
        ctaPrimary={t("hero.ctaPrimary")}
        ctaSecondary={t("hero.ctaSecondary")}
        imageAlt={t("hero.imageAlt")}
        globeTitle={t("hero.globeTitle")}
        globeCaption={t("hero.globeCaption")}
        apply={t("hero.apply")}
        applyCaption={t("hero.applyCaption")}
        stats={t.raw("hero.stats") as { value: string; label: string }[]}
      />

      {/* =========== IMPACT SECTION ========== */}
      <ImpactSection locale={locale} />

      {/* =========== PROGRAMS SECTION — horizontal filmstrip ========== */}
      <ProgramsSection locale={locale} />

      {/*  */}
    </>
  );
}
