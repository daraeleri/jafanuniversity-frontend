import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("verify");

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
          <label
            htmlFor="diploma-id"
            className="font-body block text-sm font-medium text-ink"
          >
            {t("inputLabel")}
          </label>
          <input
            id="diploma-id"
            type="text"
            placeholder={t("inputPlaceholder")}
            className="font-body mt-2 w-full rounded-lg border border-primary-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button className="font-body mt-4 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600">
            {t("verifyButton")}
          </button>
        </div>
      </div>
    </div>
  );
}
