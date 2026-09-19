import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { setRequestLocale } from "next-intl/server";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-primary-700 px-6 py-24 text-white">
        <div className="mx-auto max-w-7xl">
          <h1 className="font-heading text-5xl font-bold leading-tight">
            {t("hero.title")}
          </h1>
          <p className="font-body mt-6 max-w-2xl text-lg text-primary-100">
            {t("hero.description")}
          </p>
          <Link
            href={`/${locale}/apply`}
            className="font-body mt-8 inline-block rounded-lg bg-white px-8 py-3 font-semibold text-primary transition-colors hover:bg-primary-50"
          >
            {t("hero.cta")}
          </Link>
        </div>
      </section>

      {/* Programs Section */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <h2 className="font-heading text-3xl font-bold text-ink">
            {t("programs.title")}
          </h2>
          <p className="font-body mt-3 text-ink/70">
            {t("programs.description")}
          </p>
          <Link
            href={`/${locale}/programs`}
            className="font-body mt-6 inline-block text-sm font-semibold text-primary hover:underline"
          >
            {t("viewAll")} →
          </Link>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-primary-50 px-6 py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 md:grid-cols-4">
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">5000+</p>
            <p className="font-body mt-1 text-sm text-ink/60">{t("stats.students")}</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">30+</p>
            <p className="font-body mt-1 text-sm text-ink/60">{t("stats.programs")}</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">200+</p>
            <p className="font-body mt-1 text-sm text-ink/60">{t("stats.faculty")}</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">10000+</p>
            <p className="font-body mt-1 text-sm text-ink/60">{t("stats.graduates")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
