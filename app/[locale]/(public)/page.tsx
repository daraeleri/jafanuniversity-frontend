import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

import { Button } from "@/components/ui/Buttom";
import { ArrowUpRight } from "lucide-react";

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
      <h1>{t("title")}</h1>
      <p>{t("subtitle")}</p>
      <Button variant="solid" radius="full" icon={<ArrowUpRight size={16} />}>
        Apply Now
      </Button>

      <Button
        variant="outline"
        radius="lg"
        size="lg"
        tone="primary"
        icon={<ArrowUpRight size={18} />}
        iconPosition="left"
      >
        Explore Programs
      </Button>

      <Button variant="outline" radius="full" size="sm">
        Learn More
      </Button>
    </div>
  );
}
