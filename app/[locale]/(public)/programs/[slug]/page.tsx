import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  return (
    <div>
      <h1>{slug}</h1>
    </div>
  );
}
