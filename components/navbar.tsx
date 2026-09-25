"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import type { Locale } from "@/i18n/config";
import { locales } from "@/i18n/config";

import Container from "@/components/container";
import { HoverTextSwap } from "@/components/ui/HoverTextSwap";
import MegaPanel from "@/components/ui/MegaPanel";


/* ------------------------------------------------------------------ */
/* Dropdown data — mirrors the (public) route tree. Labels come from   */
/* i18n at render time; only hrefs and grouping live here.             */
/* ------------------------------------------------------------------ */

type DropdownItem = { href: string; labelKey: string };
type DropdownColumn = { titleKey: string; items: DropdownItem[] };

const PROGRAMS_DROPDOWN: DropdownColumn[] = [
  {
    titleKey: "faculties",
    items: [
      { href: "theology", labelKey: "theology" },
      { href: "divinity", labelKey: "divinity" },
      { href: "biblicalStudies", labelKey: "biblicalStudies" },
      { href: "ministry", labelKey: "ministry" },
      { href: "pastoralCare", labelKey: "pastoralCare" },
      { href: "churchHistory", labelKey: "churchHistory" },
    ],
  },
  {
    titleKey: "graduateSchools",
    items: [
      { href: "ethics", labelKey: "ethics" },
      { href: "philosophy", labelKey: "philosophy" },
      { href: "scripture", labelKey: "scripture" },
      { href: "liturgical", labelKey: "liturgical" },
      { href: "all", labelKey: "allPrograms" },
    ],
  },
];

// Dropdown key → columns map (kept for future multi-dropdown navs).
const DROPDOWNS: Record<string, DropdownColumn[]> = {
  programs: PROGRAMS_DROPDOWN,
};

// Featured banner artwork (Unsplash) — shared by desktop + mobile CTA.
const FEATURED_IMAGE =
  "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=1200&auto=format&fit=crop";

/* ------------------------------------------------------------------ */

const EASE = [0.16, 1, 0.3, 1] as const; // same expo-out as Button

export default function Navbar() {
  const t = useTranslations("common");
  const tDrop = useTranslations("common.navbarDropdown");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // True while a black section sits under the navbar → navbar goes black.
  const [onBlack, setOnBlack] = useState(false);
  // Which dropdown is open ("programs") — null = none.
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  // Mobile accordion state (Programs row inside the off-canvas).
  const [programsExpanded, setProgramsExpanded] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  /* -------- scrolled + black-section detection -------- */

  const updateScrollState = useCallback(() => {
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
  }, []);

  useEffect(() => {
    // Initial check on mount / route change, deferred a frame so no state
    // is set synchronously inside the effect body.
    const raf = requestAnimationFrame(updateScrollState);

    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", updateScrollState);
    };
  }, [pathname, updateScrollState]);

  // Re-check when the dropdown opens/closes: while it is open the navbar is
  // forced white, and when it closes the underlying color must be re-probed
  // (scroll position can't change while open, but the probe result may have
  // been computed while forced — this guarantees a correct re-check).
  const dropdownOpen = openDropdown !== null;
  // Columns for the currently open dropdown (keyed lookup, so a future
  // second dropdown only needs an entry in DROPDOWNS).
  const dropdownColumns = openDropdown ? (DROPDOWNS[openDropdown] ?? []) : [];

  /* -------- dropdown behavior -------- */

  const closeTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const openMenu = (key: string) => {
    clearTimeout(closeTimeout.current);
    setOpenDropdown(key);
  };

  const scheduleClose = () => {
    clearTimeout(closeTimeout.current);
    closeTimeout.current = setTimeout(() => setOpenDropdown(null), 120);
  };

  const cancelClose = () => clearTimeout(closeTimeout.current);

  const closeMenu = useCallback(() => {
    clearTimeout(closeTimeout.current);
    setOpenDropdown(null);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    setProgramsExpanded(false);
  }, []);

  // Close dropdown (and mobile menu) on route change. Next.js renders the
  // new route before this effect runs, so a deferred call is safe and keeps
  // the effect free of synchronous setState (react-hooks lint rule).
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      closeMenu();
      setMobileOpen(false);
      setProgramsExpanded(false);
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname, closeMenu]);

  // Lock page scroll while the mobile canvas is open (syncs an external
  // system — the document — no React state involved).
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Escape closes the dropdown / mobile canvas; focus returns to the trigger.
  const programsTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dropdownOpen && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (dropdownOpen) {
          closeMenu();
          programsTriggerRef.current?.focus();
        }
        setMobileOpen(false);
        setProgramsExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dropdownOpen, mobileOpen, closeMenu]);

  const switchLocale = (newLocale: Locale) => {
    // Replace the locale segment in the current path
    const segments = pathname.split("/");
    segments[1] = newLocale;
    router.push(segments.join("/"));
  };

  const links = [
    { key: "about", label: t("about"), href: `/${locale}/about` },
    {
      key: "programs",
      label: t("programs"),
      href: `/${locale}/programs`,
      dropdown: "programs" as const,
    },
    { key: "apply", label: t("apply"), href: `/${locale}/apply` },
    { key: "verify", label: t("verify"), href: `/${locale}/verify` },
    { key: "contact", label: t("contact"), href: `/${locale}/contact` },
  ];

  // While the dropdown is open the navbar must always be white — even over a
  // black section (spec). Otherwise: black section → bg-ink; scrolled → white
  // blur; top of page → transparent.
  // Dropdown open or mobile canvas open → navbar is always white (spec).
  const forcedWhite = dropdownOpen || mobileOpen;
  const solidWhite = forcedWhite || (scrolled && !onBlack);
  const black = !forcedWhite && onBlack;

  const headerClasses = [
    "fixed top-0 left-0 z-50 w-full transition-colors duration-300",
    forcedWhite
      ? "bg-white"
      : black
        ? "bg-ink"
        : solidWhite
          ? "bg-white backdrop-blur-md"
          : "bg-transparent",
  ].join(" ");

  // Text color scheme: dropdown open → always ink-on-white.
  const ink = forcedWhite || !black;

  return (
    <>
      {/*
        The close timer lives on the HEADER, not the links row: the dropdown
        panel is a DOM child of the header, so moving from the trigger into
        the panel never leaves the header subtree and never arms the close.
        The menu only closes when the cursor exits the header+panel region,
        or via click / Escape / route change.
      */}
      <header
        ref={headerRef}
        className={headerClasses}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <Container as="nav" className="flex items-center justify-between py-5">
          {/* Logo */}
          <Link
            href={`/${locale}`}
            className={`font-heading text-xl font-bold tracking-tight transition-colors ${
              ink ? "text-ink" : "text-white"
            }`}
          >
            {t("appName")}
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center justify-center gap-8 md:flex">
            {links.map((link) =>
              link.dropdown ? (
                /* ---- dropdown trigger ---- */
                <button
                  key={link.key}
                  ref={programsTriggerRef}
                  type="button"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                  onMouseEnter={() => openMenu(link.dropdown)}
                  onFocus={() => openMenu(link.dropdown)}
                  onClick={() =>
                    dropdownOpen ? closeMenu() : openMenu(link.dropdown)
                  }
                  className={`font-body text-sm transition-colors ${
                    ink
                      ? "text-ink/70 hover:text-primary"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <HoverTextSwap
                      top={link.label}
                      bottom={link.label}
                      // duration={200}
                      variant="word"
                    />
                    <motion.span
                      animate={{ rotate: dropdownOpen ? 180 : 0 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="inline-flex"
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M1 3l4 4 4-4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </motion.span>
                  </span>
                </button>
              ) : (
                /* ---- plain link ---- */
                <Link
                  key={link.key}
                  href={link.href}
                  onMouseEnter={closeMenu}
                  className={`font-body text-sm transition-colors ${
                    ink
                      ? "text-ink/70 hover:text-primary"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  <HoverTextSwap
                    top={link.label}
                    bottom={link.label}
                    // duration={200}
                    variant="word"
                  />
                </Link>
              )
            )}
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
                    ink
                      ? locale === loc
                        ? "text-primary"
                        : "text-ink/40 hover:text-ink"
                      : locale === loc
                        ? "text-white"
                        : "text-white/40 hover:text-white"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {/* Mobile Hamburger */}
            <button
              onClick={() => (mobileOpen ? closeMobile() : setMobileOpen(true))}
              className="flex flex-col gap-1.5 md:hidden"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  ink ? "bg-ink" : "bg-white"
                } ${mobileOpen ? "translate-y-2 rotate-45" : ""}`}
              />
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  ink ? "bg-ink" : "bg-white"
                } ${mobileOpen ? "opacity-0" : ""}`}
              />
              <span
                className={`block h-0.5 w-6 transition-all duration-300 ${
                  ink ? "bg-ink" : "bg-white"
                } ${mobileOpen ? "-translate-y-2 -rotate-45" : ""}`}
              />
            </button>
          </div>
        </Container>

        {/* ---------- Mega Dropdown (desktop only) ---------- */}
        <MegaPanel
          open={dropdownOpen}
          onClose={closeMenu}
          className="absolute inset-x-0 top-full hidden md:block"
          scrimClassName="top-[72px] hidden md:block"
          columns={dropdownColumns.map((column) => ({
            title: tDrop(column.titleKey),
            items: column.items.map((item) => ({
              label: tDrop(item.labelKey),
              href:
                item.href === "all"
                  ? `/${locale}/programs`
                  : `/${locale}/programs/${item.href}`,
            })),
          }))}
          featured={{
            kicker: tDrop("featuredKicker"),
            title: tDrop("featuredTitle"),
            description: tDrop("featuredDescription"),
            cta: tDrop("featuredCta"),
            href: `/${locale}/apply`,
            image: FEATURED_IMAGE,
          }}
        /> 

      </header>

      {/*
        Mobile Menu — ancient behavior restored: fixed white overlay fading
        in under the navbar (hamburger morphs to X to close), but with the
        canvas's row alignment. Rows have NO background; the Programs row
        keeps its chevron and gains an ink background only while its
        accordion is expanded.
      */}
      <div
        className={`fixed inset-0 z-40 bg-white transition-all duration-300 md:hidden ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        // inert when hidden: not focusable/tappable, hidden from a11y tree
        inert={!mobileOpen || undefined}
      >
        <nav className="flex h-full flex-col gap-1 overflow-y-auto px-4 pt-24 pb-10">
          {links.map((link) =>
            link.dropdown ? (
              /* ---- Programs row: ink background ONLY while expanded ---- */
              <div
                key={link.key}
                className={`rounded-2xl transition-colors duration-300 ${
                  programsExpanded ? "bg-ink text-white" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setProgramsExpanded((v) => !v)}
                  aria-expanded={programsExpanded}
                  className="flex w-full items-center justify-between px-5 py-5"
                >
                  <span className="font-heading text-xl font-bold uppercase tracking-wide">
                    {link.label}
                  </span>
                  <motion.span
                    animate={{ rotate: programsExpanded ? 180 : 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className={programsExpanded ? "text-white/70" : "text-ink/60"}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path
                        d="M2 5l5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {programsExpanded && (
                    <motion.div
                      key="programs-accordion"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-6 px-5 pb-6">
                        {PROGRAMS_DROPDOWN.map((column) => (
                          <div key={column.titleKey}>
                            <p className="font-body text-xs font-medium uppercase tracking-widest text-white/40">
                              {tDrop(column.titleKey)}
                            </p>
                            <ul className="mt-2 space-y-0.5">
                              {column.items.map((item) => (
                                <li key={item.href}>
                                  <Link
                                    href={
                                      item.href === "all"
                                        ? `/${locale}/programs`
                                        : `/${locale}/programs/${item.href}`
                                    }
                                    onClick={closeMobile}
                                    className="font-body flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                  >
                                    {tDrop(item.labelKey)}
                                    <ArrowUpRight size={14} className="text-white/40" />
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}

                        {/* Featured CTA — same banner style as desktop */}
                        <Link
                          href={`/${locale}/apply`}
                          onClick={closeMobile}
                          className="group relative block overflow-hidden rounded-2xl bg-ink p-6 text-white"
                        >
                          <Image
                            src={FEATURED_IMAGE}
                            alt=""
                            fill
                            sizes="100vw"
                            className="object-cover object-center"
                          />
                          <div
                            className="torn-edge-l absolute inset-y-0 left-0 w-[45%]"
                            aria-hidden="true"
                          />
                          <div
                            className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/35 to-transparent"
                            aria-hidden="true"
                          />
                          <div className="relative flex min-h-[240px] flex-col justify-end">
                            <p className="font-body max-w-[60%] text-xs font-medium uppercase tracking-widest text-white/60">
                              {tDrop("featuredKicker")}
                            </p>
                            <p className="font-heading mt-2 max-w-[60%] text-xl font-extrabold uppercase leading-tight">
                              {tDrop("featuredTitle")}
                            </p>
                            <span className="font-body mt-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                              {tDrop("featuredCta")}
                              <ArrowUpRight size={16} />
                            </span>
                          </div>
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              /* ---- plain row: no background, same alignment ---- */
              <Link
                key={link.key}
                href={link.href}
                onClick={closeMobile}
                className="font-heading rounded-2xl px-5 py-5 text-xl font-bold uppercase tracking-wide text-ink transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>
      </div>

      {/* Spacer so content isn't hidden behind fixed header */}
      <div className="h-[72px]" />
    </>
  );
}
