import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { setRequestLocale } from "next-intl/server";

export default async function ProgramsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("programs");

  return (
    <div className="px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <h1 className="font-heading text-4xl font-bold text-ink">
          {t("title")}
        </h1>
        <p className="font-body mt-3 text-ink/70">
          {t("description")}
        </p>

        {/* Program cards will be populated from API data */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-primary-100 bg-white p-6 shadow-sm">
            <h3 className="font-heading text-xl font-semibold text-ink">
              Faculty of Engineering
            </h3>
            <p className="font-body mt-2 text-sm text-ink/60">
              Computer Science, Electrical Engineering, Civil Engineering
            </p>
            <Link
              href={`/${locale}/programs/engineering`}
              className="font-body mt-4 inline-block text-sm font-semibold text-primary hover:underline"
            >
              {t("learnMore")} →
            </Link>
          </div>
          <div className="rounded-xl border border-primary-100 bg-white p-6 shadow-sm">
            <h3 className="font-heading text-xl font-semibold text-ink">
              Faculty of Business
            </h3>
            <p className="font-body mt-2 text-sm text-ink/60">
              Business Administration, Finance, Marketing
            </p>
            <Link
              href={`/${locale}/programs/business`}
              className="font-body mt-4 inline-block text-sm font-semibold text-primary hover:underline"
            >
              {t("learnMore")} →
            </Link>
          </div>
          <div className="rounded-xl border border-primary-100 bg-white p-6 shadow-sm">
            <h3 className="font-heading text-xl font-semibold text-ink">
              Faculty of Sciences
            </h3>
            <p className="font-body mt-2 text-sm text-ink/60">
              Mathematics, Physics, Biology, Chemistry
            </p>
            <Link
              href={`/${locale}/programs/sciences`}
              className="font-body mt-4 inline-block text-sm font-semibold text-primary hover:underline"
            >
              {t("learnMore")} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
