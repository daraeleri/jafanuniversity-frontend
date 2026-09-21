"use client";

import Link from "next/link";
import ParticleText from "@/components/particle-text";
import Container from "@/components/container";

const socials = [
  { name: "LinkedIn", href: "#", icon: "in" },
  { name: "Instagram", href: "#", icon: "ig" },
  { name: "Facebook", href: "#", icon: "f" },
];

const companyLinks = [
  { label: "Home", href: "/" },
  { label: "About us", href: "/about" },
  { label: "Programs", href: "/programs" },
  { label: "Admissions", href: "/apply" },
  { label: "Campus Life", href: "/campus" },
  { label: "Community", href: "/community" },
  { label: "Research", href: "/research" },
  { label: "Services", href: "/services" },
  { label: "Contact us", href: "/contact" },
];

const policies = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Cookie Settings", href: "/cookies" },
];

const marqueeItems = [
  "Theology",
  "Divinity",
  "Biblical Studies",
  "Ministry",
  "Pastoral Care",
  "Church History",
  "Ethics",
  "Philosophy",
  "Sacred Scripture",
  "Liturgical Studies",
];

export default function Footer() {
  return (
    <footer className="w-full">
      <Container>
        {/* Tagline */}
        <div className="pt-16 pb-10">
          <p className="font-heading text-2xl font-medium text-ink">
            One institution.
            <br />
            Every step of the journey.
          </p>
        </div>

        <div className="h-px bg-ink/20" />

        {/* Socials + Company + Payments */}
        <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-[1fr_2fr_1fr]">
          {/* Socials */}
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
              Socials
            </p>
            <div className="mt-4 flex gap-3">
              {socials.map((s) => (
                <Link
                  key={s.name}
                  href={s.href}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 text-sm font-semibold text-ink transition-colors hover:border-ink/60"
                >
                  {s.icon}
                </Link>
              ))}
            </div>
          </div>

          {/* Company Links */}
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
              University
            </p>
            <div className="mt-4 grid grid-cols-3 gap-x-8 gap-y-2">
              {companyLinks.map((link, i) => (
                <Link
                  key={link.href}
                  href={`/${link.href}`}
                  className={`font-body text-sm transition-colors hover:text-primary ${
                    i === 0 ? "text-primary font-semibold" : "text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact Info */}
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
              Contact
            </p>
            <p className="font-body mt-4 text-sm text-ink">
              Admissions Office
            </p>
            <p className="font-body text-sm text-ink">
              Campus Address, City, Country
            </p>
            <a
              href="mailto:info@jafanuniversity.edu"
              className="font-body mt-2 inline-block text-sm text-ink underline underline-offset-4 hover:text-primary"
            >
              info@jafanuniversity.edu
            </a>
          </div>
        </div>

        {/* Industries / Services Marquee */}
        <div className="flex gap-4">
          <span className="rounded-full border border-ink/20 px-4 py-1.5 font-body text-xs font-medium uppercase tracking-wider text-ink">
            Programs
          </span>
          <span className="rounded-full border border-ink/20 px-4 py-1.5 font-body text-xs font-medium uppercase tracking-wider text-ink/40">
            Research
          </span>
        </div>
      </Container>

      {/* Marquee — wider container, overflow hidden */}
      <div className="mx-auto max-w-[88vw] overflow-hidden py-8">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} className="mx-4 font-heading text-2xl font-bold text-ink/10 md:text-3xl">
              {item}
              <span className="mx-4 text-ink/10">•</span>
            </span>
          ))}
        </div>
      </div>

      <Container>
        <div className="h-px bg-ink/20" />

        {/* Bottom Info */}
        <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-3">
          {/* Head Office */}
          <div>
            <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
              Head Office
            </p>
            <p className="font-body mt-4 text-sm font-semibold text-ink">
              Campus Address,
              <br />
              City, Country.
            </p>
            <a
              href="#"
              className="font-body mt-2 inline-block text-sm text-ink underline underline-offset-4 hover:text-primary"
            >
              Direction on Google
            </a>
          </div>

          {/* Email & Hotline */}
          <div>
            <div>
              <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
                Email
              </p>
              <p className="font-body mt-4 text-sm font-semibold text-ink">
                info@jafanuniversity.edu
              </p>
            </div>
            <div className="mt-8">
              <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
                Hotline
              </p>
              <p className="font-body mt-4 text-sm font-semibold text-ink">
                +1 (000) 000 0000
              </p>
            </div>
          </div>

          {/* Office Hours */}
          <div>
            <div>
              <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
                Operating Across
              </p>
              <p className="font-body mt-4 text-sm font-semibold text-ink">
                North America / Europe / Africa
              </p>
            </div>
            <div className="mt-8">
              <p className="font-body text-xs font-medium uppercase tracking-widest text-ink/50">
                Office Hours
              </p>
              <p className="font-body mt-4 text-sm font-semibold text-ink">
                Monday - Friday / 8:00AM - 5:00PM
              </p>
            </div>
          </div>
        </div>

        <div className="h-px bg-ink/20" />

        {/* Copyright */}
        <div className="py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-body text-xs uppercase tracking-wider text-ink/50">
              © {new Date().getFullYear()} Jafan University
            </p>
            <div className="flex flex-wrap gap-4">
              {policies.map((p) => (
                <Link
                  key={p.href}
                  href={p.href}
                  className="font-body text-xs uppercase tracking-wider text-ink/50 transition-colors hover:text-ink"
                >
                  {p.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Dotted Particle Text */}
        <div className="pb-8">
          <ParticleText text="JAFAN UNIVERSITY" />
        </div>
      </Container>
    </footer>
  );
}
