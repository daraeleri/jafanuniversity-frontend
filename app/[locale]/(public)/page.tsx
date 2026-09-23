import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";

import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/Buttom";
import { HoverTextSwap } from "@/components/ui/HoverTextSwap";
import Container from "@/components/container";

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
      <Container>
        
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

        {/* HoverTextSwap live demo */}
        <section className="mt-14 flex flex-col gap-6 pb-16">
          <span className="text-sm font-medium tracking-widest text-ink/60 uppercase">
            HoverTextSwap demo
          </span>

          {/* big heading: default 300ms / 50ms stagger */}
          <h2 className="text-6xl">
            <HoverTextSwap top="ABOUT" bottom="JAFAN" />
          </h2>

        </section>
      </Container>
    </div>
  );
}
