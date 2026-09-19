import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("programs");

  return (
    <div className="px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <h1 className="font-heading text-4xl font-bold capitalize text-ink">
          {slug.replace("-", " ")}
        </h1>
        <p className="font-body mt-3 text-ink/70">
          Program details will be loaded from the API.
        </p>
      </div>
    </div>
  );
}
