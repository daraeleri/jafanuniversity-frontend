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
    <div className="overflow-x-hidden">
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

          <p className="text-sm text-ink/60">
            Variation 1 —  (default): letters rise one by one
          </p>
          <h2 className="text-6xl">
            <HoverTextSwap top="ABOUT" bottom="JAFAN" />
          </h2>

          <p className="text-sm text-ink/60">
            Variation 2 —  the whole word moves as one piece
          </p>
          <h2 className="text-6xl">
            <HoverTextSwap top="ABOUT" bottom="JAFAN" variant="word" />
          </h2>

        </section>
      </Container>

      {/*
        Black section demo — opts in with data-navbar="black", so the
        navbar turns black (bg-ink, white text) exactly while this section
        sits under it, and keeps its current color anywhere else.
      */}
      <section
        data-navbar="black"
        className="mt-16 flex min-h-[85vh] flex-col justify-center gap-6 bg-ink px-6 py-32 text-white md:px-12"
      >
        <span className="text-sm font-medium tracking-widest text-white/50 uppercase">
          Navbar demo — scroll up and down
        </span>

        <h2 className="text-6xl">
          <HoverTextSwap top="BLACK SECTION" bottom="NAVBAR IS BLACK" />
        </h2>

        <p className="max-w-xl text-white/60">
          This section opted in with <code>{'data-navbar="black"'}</code>. While it
          sits under the navbar, the navbar turns black with white text. Scroll
          it past the top of the screen and the navbar returns to its normal
          transparent / white style.
        </p>
      </section>
    </div>
  );
}
