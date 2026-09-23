"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";

import type { Locale } from "@/i18n/config";
import { locales } from "@/i18n/config";

import Container from "@/components/container";
import { HoverTextSwap } from "@/components/ui/HoverTextSwap";

export default function Navbar() {
  const t = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // True while a black section sits under the navbar → navbar goes black.
  const [onBlack, setOnBlack] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      // Probe line = the navbar's bottom edge. The navbar is "over black"
      // when any section marked data-navbar="black" covers that line.
      const probe = headerRef.current?.offsetHeight ?? 72;
      const overBlack = Array.from(
        document.querySelectorAll<HTMLElement>('[data-navbar="black"]')
      ).some((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= probe && rect.bottom >= probe;
      });
      setOnBlack(overBlack);
    };

    // Initial check on mount / route change, deferred a frame so no state
    // is set synchronously inside the effect body.
    const raf = requestAnimationFrame(handleScroll);

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const switchLocale = (newLocale: Locale) => {
    // Replace the locale segment in the current path
    const segments = pathname.split("/");
    segments[1] = newLocale;
    router.push(segments.join("/"));
  };


  const links = [
    { label: t("about"), href: `/${locale}/about` },
    { label: t("programs"), href: `/${locale}/programs` },
    { label: t("apply"), href: `/${locale}/apply` },
    { label: t("verify"), href: `/${locale}/verify` },
    { label: t("contact"), href: `/${locale}/contact` },
  ];

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 z-50 w-full transition-all duration-300 ${
          onBlack
            ? "bg-ink"
            : scrolled
              ? "bg-white backdrop-blur-md"
              : "bg-transparent"
        }`}
      >
        <Container as="nav" className="flex items-center justify-between py-5">
          {/* Logo */}
          <Link
            href={`/${locale}`}
            className={`font-heading text-xl font-bold tracking-tight transition-colors ${
              onBlack ? "text-white" : "text-ink"
            }`}
          >
            {t("appName")}
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-8 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`font-body text-sm transition-colors ${
                  onBlack
                    ? "text-white/70 hover:text-white"
                    : "text-ink/70 hover:text-primary"
                }`}
              >
                <HoverTextSwap top={link.label} bottom={link.label} duration={200} />
              </Link>
            ))}
          </div>

          {/* Right Side: Language Switcher + Mobile Toggle */}
          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <div className="flex items-center gap-1">
              {locales.map((loc) => (
                <button
                  key={loc}
                  onClick={() => switchLocale(loc)}
                  className={`font-body px-2 py-1 text-xs font-medium uppercase tracking-wider transition-colors ${
                    onBlack
                      ? locale === loc
                        ? "text-white"
                        : "text-white/40 hover:text-white"
                      : locale === loc
                        ? "text-primary"
                        : "text-ink/40 hover:text-ink"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex flex-col gap-1.5 md:hidden"
              aria-label="Toggle menu"
            >
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  onBlack ? "bg-white" : "bg-ink"
                } ${mobileOpen ? "translate-y-2 rotate-45" : ""}`}
              />
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  onBlack ? "bg-white" : "bg-ink"
                } ${mobileOpen ? "opacity-0" : ""}`}
              />
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  onBlack ? "bg-white" : "bg-ink"
                } ${mobileOpen ? "-translate-y-2 -rotate-45" : ""}`}
              />
            </button>
          </div>
        </Container>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-40 bg-white transition-all duration-300 md:hidden ${
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex h-full flex-col items-center justify-center gap-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-heading text-2xl font-medium text-ink transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Spacer so content isn't hidden behind fixed header */}
      <div className="h-[72px]" />
    </>
  );
}
