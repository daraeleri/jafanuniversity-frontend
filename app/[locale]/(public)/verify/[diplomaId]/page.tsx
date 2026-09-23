import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("verify");

  return (
    <div>
      {/* data-navbar="black" → navbar flips to black while this hero sits under it */}
      <section
        data-navbar="black"
        className="flex min-h-[60vh] flex-col justify-center gap-4 bg-ink px-6 py-24 text-white md:px-12"
      >
        <span className="text-sm font-medium tracking-widest text-white/50 uppercase">
          Verification
        </span>
        <h1 className="text-5xl font-bold md:text-6xl">{t("title")}</h1>
        <p className="max-w-xl text-white/60">{t("description")}</p>
      </section>

      <section className="py-24">
        <div className="text-ink/40">Verification form to come.</div>
      </section>
    </div>
  );
}
