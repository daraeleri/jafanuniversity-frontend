import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("apply");

  return (
    <div className="px-6 py-16">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-heading text-4xl font-bold text-ink">
          {t("title")}
        </h1>
        <p className="font-body mt-3 text-ink/70">
          {t("description")}
        </p>

        <div className="mt-12 rounded-xl border border-primary-100 bg-white p-8 shadow-sm">
          <h2 className="font-heading text-xl font-semibold text-ink">
            {t("requirements")}
          </h2>
          <p className="font-body mt-2 text-sm text-ink/60">
            Application form will be implemented here.
          </p>
        </div>
      </div>
    </div>
  );
}
