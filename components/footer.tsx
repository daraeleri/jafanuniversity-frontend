"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";

import Container from "@/components/container";
import ParticleText from "@/components/particle-text";
import { HoverTextSwap } from "@/components/ui/HoverTextSwap";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * Footer — modelled on the United Carriers footer: big two-line tagline,
 * hairline rules, labelled link columns, a dotted world map beside the
 * contact blocks, legal row, then the giant particle wordmark.
 * The mosaic signature shows up as a strip of palette tiles and square
 * social buttons.
 */

const EASE = [0.16, 1, 0.3, 1] as const;

const socials = [
  { name: "LinkedIn", href: "#", icon: "in" },
  { name: "Instagram", href: "#", icon: "ig" },
  { name: "Facebook", href: "#", icon: "f" },
];

const FIELDS = [
  "theology",
  "divinity",
  "biblicalStudies",
  "ministry",
  "pastoralCare",
  "churchHistory",
  "ethics",
  "philosophy",
  "scripture",
  "liturgical",
] as const;

const LEVELS = ["certificate", "diploma", "bachelor", "masters", "doctorate"];

const TILE_COLS = 40;
const tileClass = (v: number) =>
  v < 0.16
    ? "bg-primary"
    : v < 0.26
      ? "bg-ink"
      : v < 0.46
        ? "bg-primary/25"
        : v < 0.5
          ? "bg-ink/10"
          : "bg-transparent";

/** A link that swaps its label on hover (word roll). */
function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="font-body inline-block text-sm text-ink/80 transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none"
    >
      <HoverTextSwap top={label} bottom={label} variant="word" />
    </Link>
  );
}

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
      {children}
    </p>
  );
}

export default function Footer() {
  const t = useTranslations("footer");
  const tDrop = useTranslations("common.navbarDropdown");
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const l = (path: string) => `/${locale}${path}`;

  const universityLinks = [
    { label: t("links.home"), href: l("") },
    { label: t("links.about"), href: l("/about") },
    { label: t("links.apply"), href: l("/apply") },
    { label: t("links.research"), href: l("/research") },
    { label: t("links.community"), href: l("/community") },
    { label: t("links.contact"), href: l("/contact") },
  ];
  const programLinks = [
    ...LEVELS.map((slug) => ({
      label: t(`levels.${slug}`),
      href: l(`/programs/${slug}`),
    })),
    { label: t("links.programsAll"), href: l("/programs") },
  ];
  const studentLinks = [
    { label: t("links.apply"), href: l("/apply") },
    { label: t("links.verify"), href: l("/verify") },
    { label: t("links.portal"), href: l("/student") },
    { label: t("links.support"), href: l("/contact") },
  ];
  const policies = [
    { label: t("privacy"), href: l("/privacy") },
    { label: t("terms"), href: l("/terms") },
    { label: t("cookies"), href: l("/cookies") },
  ];

  return (
    <footer className="w-full">
      <Container>
        {/* Tagline */}
        <div className="pt-16 pb-10 md:pt-24 md:pb-14">
          <p className="font-heading text-[clamp(2rem,5vw,4.25rem)] leading-[1.02] font-medium tracking-tight text-ink">
            {t("tagline.0")}
            <br />
            <span className="text-ink/35">{t("tagline.1")}</span>
          </p>
        </div>

        <div className="h-px bg-ink/20" />

        {/* Socials + link columns */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 py-12 md:grid-cols-4 md:py-16 lg:grid-cols-[1.1fr_1fr_1fr_1.4fr]">
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <ColumnTitle>{t("socials")}</ColumnTitle>
            <div className="mt-4 flex gap-2">
              {socials.map((s) => (
                <Link
                  key={s.name}
                  href={s.href}
                  aria-label={s.name}
                  className="font-body grid h-11 w-11 place-items-center border border-ink/20 text-sm font-semibold text-ink transition-colors duration-300 hover:border-primary hover:bg-primary hover:text-white focus-visible:border-primary focus-visible:bg-primary focus-visible:text-white focus-visible:outline-none"
                >
                  {s.icon}
                </Link>
              ))}
            </div>
          </div>

          <nav aria-label={t("university")}>
            <ColumnTitle>{t("university")}</ColumnTitle>
            <ul className="mt-4 space-y-2.5">
              {universityLinks.map((link) => (
                <li key={link.label}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t("programs")}>
            <ColumnTitle>{t("programs")}</ColumnTitle>
            <ul className="mt-4 space-y-2.5">
              {programLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 md:col-span-1">
            <ColumnTitle>{t("onlineTitle")}</ColumnTitle>
            <p className="font-body mt-4 max-w-[34ch] text-sm leading-relaxed text-ink/70">
              {t("onlineBody")}
            </p>
            <ul className="mt-6 space-y-2.5">
              {studentLinks.map((link) => (
                <li key={link.label}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>

      {/* Fields marquee */}
      <div
        className="overflow-hidden border-y border-ink/10 py-6"
        aria-hidden="true"
      >
        <div className="animate-marquee flex w-max whitespace-nowrap">
          {[...FIELDS, ...FIELDS].map((key, i) => (
            <span
              key={i}
              className="font-heading mx-4 text-2xl font-bold text-ink/10 md:text-4xl"
            >
              {tDrop(key)}
              <span className="mx-4">•</span>
            </span>
          ))}
        </div>
      </div>

      <Container>
        {/* Contact blocks + dotted world map */}
        <div className="grid grid-cols-1 gap-12 py-12 md:py-16 lg:grid-cols-[1fr_1.3fr]">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
            <div>
              <ColumnTitle>{t("office")}</ColumnTitle>
              <p className="font-body mt-4 text-sm leading-relaxed font-semibold text-ink">
                {t("officeValue")}
              </p>
              <div className="mt-8">
                <ColumnTitle>{t("operating")}</ColumnTitle>
                <p className="font-body mt-4 text-sm font-semibold text-ink">
                  {t("operatingValue")}
                </p>
              </div>
            </div>
            <div>
              <ColumnTitle>{t("email")}</ColumnTitle>
              <a
                href="mailto:info@jafanuniversity.edu"
                className="font-body mt-4 inline-block text-sm font-semibold text-ink underline underline-offset-4 transition-colors hover:text-primary"
              >
                info@jafanuniversity.edu
              </a>
              <div className="mt-8">
                <ColumnTitle>{t("hotline")}</ColumnTitle>
                <a
                  href="tel:+237000000000"
                  className="font-body mt-4 inline-block text-sm font-semibold text-ink transition-colors hover:text-primary"
                >
                  +237 000 000 000
                </a>
              </div>
              <div className="mt-8">
                <ColumnTitle>{t("hours")}</ColumnTitle>
                <p className="font-body mt-4 text-sm font-semibold text-ink">
                  {t("hoursValue")}
                </p>
              </div>
            </div>
          </div>

          {/* Dotted world map — the SVG is only a mask; the dots are a
              radial-gradient, so it recolours with one class. */}
          <div
            role="img"
            aria-label={t("mapAlt")}
            className="w-full self-center aspect-[1009/666] bg-ink/70"
            style={{
              backgroundImage:
                "radial-gradient(circle, var(--color-ink) 1.1px, transparent 1.6px)",
              backgroundSize: "7px 7px",
              backgroundColor: "transparent",
              maskImage: "url(/world.svg)",
              WebkitMaskImage: "url(/world.svg)",
              maskSize: "contain",
              WebkitMaskSize: "contain",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              opacity: 0.55,
            }}
          />
        </div>

        {/* Mosaic strip — the site's signature, as a divider */}
        <div
          aria-hidden="true"
          className="grid"
          style={{ gridTemplateColumns: `repeat(${TILE_COLS}, 1fr)` }}
        >
          {Array.from({ length: TILE_COLS }, (_, c) => (
            <motion.span
              key={c}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-5% 0px" }}
              transition={{ duration: 0.5, delay: c * 0.02, ease: EASE }}
              className={`aspect-square ${tileClass(mosaicRand(40, c))}`}
            />
          ))}
        </div>

        {/* Legal row */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
          <p className="font-body text-xs uppercase tracking-wider text-ink/50">
            © {new Date().getFullYear()} {t("copyright")}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {policies.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="font-body text-xs uppercase tracking-wider text-ink/50 transition-colors hover:text-ink"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Particle wordmark */}
        <div className="pb-8">
          <ParticleText text="JAFAN UNIVERSITY" />
        </div>
      </Container>
    </footer>
  );
}
