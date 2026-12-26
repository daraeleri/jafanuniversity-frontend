import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import ParticleGlobe from "@/components/particle-globe";
import { mosaicRand } from "@/components/pages/home/mosaic";

/**
 * HeroBento — the home hero as a bento board.
 *
 * Bee to Green gives the rounded, friendly tile language; United Carriers
 * gives the big-figure stat tiles; the mosaic hash gives the signature
 * (pattern corners, graduate framed by blocks). One headline tile, one
 * graduate tile, a globe tile and three stat tiles — all rise in once the
 * intro finishes (.hero-rise / --d stagger).
 */

type Stat = { value: string; label: string };

interface HeroBentoProps {
  locale: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  imageAlt: string;
  globeTitle: string;
  globeCaption: string;
  apply: string;
  applyCaption: string;
  stats: Stat[];
}

const rise = (d: number) => ({ "--d": `${d}s` }) as React.CSSProperties;

/** A cols×rows patch of mosaic tiles, deterministic per `seed`. */
function MosaicPatch({
  cols,
  rows,
  seed,
  palette,
  className = "",
}: {
  cols: number;
  rows: number;
  seed: number;
  palette: [string, string, string];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {Array.from({ length: cols * rows }, (_, i) => {
        const v = mosaicRand(seed + Math.floor(i / cols), i % cols);
        return (
          <span
            key={i}
            className={`aspect-square ${
              v < 0.2 ? palette[0] : v < 0.4 ? palette[1] : v < 0.55 ? palette[2] : ""
            }`}
          />
        );
      })}
    </div>
  );
}

export default function HeroBento({
  locale,
  eyebrow,
  title,
  subtitle,
  ctaPrimary,
  ctaSecondary,
  imageAlt,
  globeTitle,
  globeCaption,
  apply,
  applyCaption,
  stats,
}: HeroBentoProps) {
  return (
    <section className="relative bg-primary-50 pt-[88px] pb-3 md:pb-4">
      <div className="mx-auto w-full max-w-[1760px] px-3 md:px-4">
        <div className="grid grid-cols-2 gap-3 lg:h-[calc(100svh-104px)] lg:min-h-[640px] lg:grid-cols-12 lg:grid-rows-6">
          {/* A — headline */}
          <div
            style={rise(0)}
            className="hero-rise relative col-span-2 flex flex-col justify-between overflow-hidden rounded-[2rem] bg-ink p-7 text-white sm:p-10 lg:col-span-7 lg:row-span-4"
          >
            <MosaicPatch
              cols={6}
              rows={3}
              seed={3}
              palette={["bg-primary", "bg-white/15", "bg-primary/40"]}
              className="absolute top-0 right-0 w-40 sm:w-56"
            />
            <p className="font-body relative z-10 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-white/70">
              <span aria-hidden="true" className="grid h-3 w-3 grid-cols-2 gap-px">
                <span className="bg-primary-400" />
                <span className="bg-white" />
                <span className="bg-white/30" />
                <span className="bg-primary-400/60" />
              </span>
              {eyebrow}
            </p>

            <div className="relative z-10 mt-16 lg:mt-0">
              <h1 className="font-heading text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.95] font-bold tracking-tight">
                {title}
              </h1>
              <p className="font-body mt-6 max-w-md text-sm leading-relaxed text-white/65 md:text-base">
                {subtitle}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  variant="solid"
                  tone="white"
                  radius="full"
                  size="lg"
                  href={`/${locale}/programs`}
                  icon={<ArrowUpRight size={18} />}
                >
                  {ctaPrimary}
                </Button>
                <Button
                  variant="outline"
                  tone="white"
                  radius="full"
                  size="lg"
                  href={`/${locale}/about`}
                >
                  {ctaSecondary}
                </Button>
              </div>
            </div>
          </div>

          {/* B — graduate */}
          <div
            style={rise(0.08)}
            className="hero-rise relative col-span-2 min-h-[380px] overflow-hidden rounded-[2rem] bg-primary-100 lg:col-span-5 lg:row-span-4 lg:min-h-0"
          >
            <MosaicPatch
              cols={8}
              rows={8}
              seed={11}
              palette={["bg-primary", "bg-primary-200", "bg-primary-300/60"]}
              className="absolute inset-0 w-full"
            />
            <Image
              src="/images/hero-image.png"
              alt={imageAlt}
              width={1344}
              height={1170}
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="absolute bottom-0 left-1/2 h-[92%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
            />
            {/* Apply chip */}
            <Link
              href={`/${locale}/apply`}
              className="group font-body absolute top-5 left-5 z-10 flex items-center gap-3 rounded-full bg-white py-2 pr-2 pl-5 text-ink shadow-[0_8px_24px_-8px_rgba(12,24,204,0.35)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold">{apply}</span>
                <span className="text-[11px] text-ink/55">{applyCaption}</span>
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-white transition-transform duration-300 group-hover:rotate-45">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </div>

          {/* C — stat 1 (primary) */}
          <div
            style={rise(0.16)}
            className="hero-rise relative col-span-1 flex min-h-[170px] flex-col justify-between overflow-hidden rounded-[2rem] bg-primary p-6 text-white lg:col-span-3 lg:row-span-2 lg:min-h-0"
          >
            <MosaicPatch
              cols={6}
              rows={2}
              seed={21}
              palette={["bg-white/25", "bg-white/10", "bg-primary-400"]}
              className="absolute right-0 bottom-0 w-32"
            />
            <p className="font-body relative text-xs uppercase tracking-widest text-white/70">
              {stats[0].label}
            </p>
            <p className="font-heading relative text-6xl font-bold tracking-tight lg:text-7xl">
              {stats[0].value}
            </p>
          </div>

          {/* D — globe */}
          <div
            style={rise(0.24)}
            className="hero-rise relative order-last col-span-2 min-h-[280px] overflow-hidden rounded-[2rem] bg-ink text-white lg:order-none lg:col-span-4 lg:row-span-2 lg:min-h-0"
          >
            <div className="absolute inset-x-0 top-0 bottom-16 lg:inset-y-0 lg:right-auto lg:w-[56%]">
              <ParticleGlobe className="absolute inset-0" />
            </div>
            <div className="absolute right-6 bottom-5 left-6 lg:top-auto lg:bottom-6 lg:left-[58%]">
              <p className="font-heading text-2xl leading-tight font-bold tracking-tight lg:text-3xl">
                {globeTitle}
              </p>
              <p className="font-body mt-1 text-xs text-white/60">{globeCaption}</p>
            </div>
          </div>

          {/* E — stat 2 (white) */}
          <div
            style={rise(0.32)}
            className="hero-rise relative col-span-1 flex min-h-[170px] flex-col justify-between overflow-hidden rounded-[2rem] bg-white p-6 text-ink lg:col-span-3 lg:row-span-2 lg:min-h-0"
          >
            <p className="font-body text-xs uppercase tracking-widest text-ink/50">
              {stats[1].label}
            </p>
            <p className="font-heading text-6xl font-bold tracking-tight lg:text-7xl">
              {stats[1].value}
            </p>
          </div>

          {/* F — stat 3 (tint) */}
          <div
            style={rise(0.4)}
            className="hero-rise relative col-span-2 flex min-h-[130px] flex-col justify-between overflow-hidden rounded-[2rem] bg-primary-200 p-6 text-primary-950 lg:col-span-2 lg:row-span-2 lg:min-h-0"
          >
            <p className="font-body max-w-[10rem] text-xs uppercase tracking-widest text-primary-950/70">
              {stats[2].label}
            </p>
            <p className="font-heading text-6xl font-bold tracking-tight lg:text-7xl">
              {stats[2].value}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
