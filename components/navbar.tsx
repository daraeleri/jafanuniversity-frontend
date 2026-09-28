"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CreditCard,
  GraduationCap,
  Languages,
  LayoutDashboard,
  LogOut,
} from "lucide-react";

import type { Locale } from "@/i18n/config";
import { locales } from "@/i18n/config";

import Container from "@/components/container";
import { HoverTextSwap } from "@/components/ui/HoverTextSwap";
import MegaPanel from "@/components/ui/MegaPanel";
import { useCurrentUser } from "@/hooks/use-current-user";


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

// Default avatar shown when a logged-in user has no profile picture.
const AVATAR_FALLBACK = "https://i.pravatar.cc/144";

/* ------------------------------------------------------------------ */

const EASE = [0.16, 1, 0.3, 1] as const; // same expo-out as Button

/* ------------------------------------------------------------------ */
/* Country flags — tiny inline SVG circles. Drawn by hand because      */
/* emoji flags don't render on Windows. useId keeps the clipPath ids   */
/* unique (colons are stripped — invalid inside url(#…) references).   */
/* ------------------------------------------------------------------ */

function FlagFR({ className = "" }: { className?: string }) {
  const clipId = `flag-fr-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 shrink-0 ring-1 ring-ink/10 ${className}`}
      aria-hidden="true"
    >
      <clipPath id={clipId}>
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#fff" />
        <rect width="8" height="24" fill="#002395" />
        <rect x="16" width="8" height="24" fill="#ED2939" />
      </g>
    </svg>
  );
}

function FlagGB({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const circleId = `flag-gb-c-${uid}`;
  const cornersId = `flag-gb-t-${uid}`;
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 shrink-0 ring-1 ring-ink/10 ${className}`}
      aria-hidden="true"
    >
      <clipPath id={circleId}>
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      {/* The four corner triangles where the red diagonals are
          counterchanged, per the simplified Union Jack construction. */}
      <clipPath id={cornersId}>
        <path d="M12 12h12v12zM12 12v12H0zM0 12V0h12zM12 12V0h12z" />
      </clipPath>
      <g clipPath={`url(#${circleId})`}>
        <rect width="24" height="24" fill="#012169" />
        <path d="M0 0l24 24M24 0L0 24" stroke="#fff" strokeWidth="4.4" />
        <path
          d="M0 0l24 24M24 0L0 24"
          stroke="#C8102E"
          strokeWidth="2.6"
          clipPath={`url(#${cornersId})`}
        />
        <path d="M12 0v24M0 12h24" stroke="#fff" strokeWidth="7.2" />
        <path d="M12 0v24M0 12h24" stroke="#C8102E" strokeWidth="4.2" />
      </g>
    </svg>
  );
}

export default function Navbar() {
  const t = useTranslations("common");
  const tMenu = useTranslations("common.userMenu");
  const tDrop = useTranslations("common.navbarDropdown");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  // Logged-in user (null while loading / logged out) — drives the avatar
  // + account card in the navbar.
  const { user } = useCurrentUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // True while a black section sits under the navbar → navbar goes black.
  const [onBlack, setOnBlack] = useState(false);
  // Which dropdown is open ("programs") — null = none.
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  // Mobile accordion state (Programs row inside the off-canvas).
  const [programsExpanded, setProgramsExpanded] = useState(false);
  // Language card open state (independent of the navbar dropdown system).
  const [langOpen, setLangOpen] = useState(false);
  // Fixed position for the floating language card (measured from the trigger).
  const [langPos, setLangPos] = useState({ top: 76, right: 24 });
  const langTriggerRef = useRef<HTMLButtonElement>(null);
  // Account card (logged-in avatar dropdown) — same floating-card system.
  const [userOpen, setUserOpen] = useState(false);
  const [userPos, setUserPos] = useState({ top: 76, right: 24 });
  const userTriggerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion() ?? false;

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
    setLangOpen(false);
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

  // Opening the language card closes the mega dropdown, and vice versa.
  // The card floats free of the header: it is anchored just below the
  // trigger (measured live) and rendered outside the <header> element.
  // Shared opener for the floating cards (language + account): closes the
  // mega dropdown, measures the trigger and positions the card just below
  // it. Each card keeps its own position + open state.
  const openLayer = useCallback(
    (
      trigger: HTMLElement | null,
      setPos: typeof setLangPos,
      setOpen: (open: boolean) => void
    ) => {
      clearTimeout(closeTimeout.current);
      setOpenDropdown(null);
      const rect = trigger?.getBoundingClientRect();
      if (rect) {
        setPos({
          top: rect.bottom + 35,
          right: Math.max(window.innerWidth - rect.right, 16),
        });
      }
      setOpen(true);
    },
    []
  );

  const openLang = useCallback(() => {
    openLayer(langTriggerRef.current, setLangPos, setLangOpen);
  }, [openLayer]);

  const openUser = useCallback(() => {
    openLayer(userTriggerRef.current, setUserPos, setUserOpen);
  }, [openLayer]);

  // Close dropdown (and mobile menu) on route change. Next.js renders the
  // new route before this effect runs, so a deferred call is safe and keeps
  // the effect free of synchronous setState (react-hooks lint rule).
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      closeMenu();
      setLangOpen(false);
      setUserOpen(false);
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

  // Escape closes the dropdown / language card / mobile canvas; focus
  // returns to the trigger that owns the open layer.
  const programsTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dropdownOpen && !mobileOpen && !langOpen && !userOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (langOpen) {
          setLangOpen(false);
          langTriggerRef.current?.focus();
        }
        if (userOpen) {
          setUserOpen(false);
          userTriggerRef.current?.focus();
        }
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
  }, [dropdownOpen, mobileOpen, langOpen, userOpen, closeMenu]);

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
  // black section (spec). Dropdown open, language card open or mobile canvas
  // open → navbar is always white (spec).
  const forcedWhite = dropdownOpen || mobileOpen || langOpen || userOpen;

  // Transparent only while pinned over the hero at the very top of the
  // page (scrollY ≤ 20). Any scroll turns the bar white with blur, except
  // when a black section has scrolled up under it — then the bar follows
  // the section and turns ink. Pages without a hero (no data-navbar="black"
  // section) get white immediately, so the bar never sits transparent
  // over white content.
  const heroTop = !forcedWhite && onBlack && !scrolled;
  const black = !forcedWhite && onBlack && scrolled;
  const solidWhite = !forcedWhite && !black && !heroTop;

  // Text color scheme: white text while the bar is transparent over the
  // dark hero or filled ink; ink-on-white otherwise.
  const ink = forcedWhite || !(black || heroTop);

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

          {/* Right Side: Account + Language Switcher + Mobile Toggle */}
          <div className="flex items-center gap-4">
            {/*
              Account trigger (logged-in only) — round avatar + name +
              chevron. The chevron uses the same rotate animation as the
              Programs dropdown; the card it opens mirrors the language card.
            */}
            {user && (
              <button
                ref={userTriggerRef}
                type="button"
                onClick={() => (userOpen ? setUserOpen(false) : openUser())}
                aria-expanded={userOpen}
                aria-haspopup="true"
                aria-label={user.name}
                className={`flex items-center gap-2 rounded-full transition-colors ${
                  userOpen
                    ? "text-ink"
                    : ink
                      ? "text-ink/80 hover:text-primary"
                      : "text-white/80 hover:text-white"
                }`}
              >
                <span className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-ink/10">
                  <Image
                    src={user.avatarUrl ?? AVATAR_FALLBACK}
                    alt=""
                    fill
                    sizes="32px"
                    className="object-cover object-center"
                  />
                </span>
                <span className="font-body hidden text-sm font-medium lg:block">
                  {user.name}
                </span>
                <motion.span
                  animate={{ rotate: userOpen ? 180 : 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="hidden lg:inline-flex"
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
              </button>
            )}

            {/* Language Switcher — icon + current initials, opens the card */}
            <div className="relative">
              <button
                ref={langTriggerRef}
                type="button"
                onClick={() => (langOpen ? setLangOpen(false) : openLang())}
                aria-expanded={langOpen}
                aria-haspopup="true"
                aria-label={t("language")}
                className={`flex items-center gap-1.5 border p-2 rounded-md transition-colors ${
                  ink
                    ? "text-ink/70 hover:text-primary border-ink/20"
                    : "text-white/70 hover:text-white border-white/20"
                }`}
              >
                <Languages size={18} strokeWidth={1.75} aria-hidden="true" />
                <span className="font-body text-xs font-semibold uppercase tracking-wider">
                  {locale}
                </span>
              </button>
            </div>

            {/* Mobile Hamburger */}
            <button
              onClick={() => {
                setLangOpen(false);
                setUserOpen(false);
                if (mobileOpen) {
                  closeMobile();
                } else {
                  setMobileOpen(true);
                }
              }}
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
          className="absolute inset-x-0 top-[72px] hidden md:block"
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
        Language card — a floating card OUTSIDE the navbar DOM (fixed, z-50),
        anchored under the language trigger (measured live on open). Uses the
        same scrim treatment as the mega panel. z-index map: navbar 50,
        mega scrim 40, card scrim 45, card 55, mobile canvas 40.
      */}
      <AnimatePresence>
        {langOpen && (
          <>
            {/* Scrim — same treatment as the mega panel */}
            <motion.div
              key="lang-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={() => setLangOpen(false)}
              className="fixed inset-0 top-[72px] z-45 bg-ink/20 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            {/* The card itself */}
            <motion.div
              key="lang-card"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.97 }
              }
              animate={
                reduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.98 }
              }
              transition={{ duration: 0.35, ease: EASE }}
              style={{ top: langPos.top, right: langPos.right }}
              className="fixed z-55 w-64 rounded-2xl border border-ink/5 bg-white p-4 shadow-[0_24px_48px_-16px_rgba(24,24,24,0.18)]"
              role="menu"
              aria-label={t("language")}
            >
              <p className="font-body px-2 text-xs font-medium uppercase tracking-widest text-ink/40">
                {t("language")}
              </p>
              <ul className="mt-3 space-y-1">
                {locales.map((loc) => (
                  <li key={loc}>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={locale === loc}
                      onClick={() => {
                        setLangOpen(false);
                        switchLocale(loc);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 transition-colors ${
                        locale === loc
                          ? "bg-primary-50 text-primary"
                        : "text-ink/80 hover:bg-primary-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {loc === "en" ? <FlagGB /> : <FlagFR />}
                        <span className="font-body text-sm">
                          {loc === "en" ? "English" : "Français"}
                        </span>
                      </span>
                      {locale === loc && (
                        <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/*
        Account card (logged-in avatar dropdown) — same floating-card system
        as the language card, styled after the reference image: header block
        with avatar, name + email on an ink background, then a "Account"
        section of rows (icon left, chevron right, hover ink tint), a
        sign-out divider and a sign-out row at the bottom.
      */}
      <AnimatePresence>
        {userOpen && user && (
          <>
            {/* Scrim — same treatment as the language card */}
            <motion.div
              key="user-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={() => setUserOpen(false)}
              className="fixed inset-0 top-[72px] z-45 bg-ink/20 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            {/* The card itself */}
            <motion.div
              key="user-card"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.97 }
              }
              animate={
                reduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.98 }
              }
              transition={{ duration: 0.35, ease: EASE }}
              style={{ top: userPos.top, right: userPos.right }}
              className="fixed z-55 w-64 overflow-hidden rounded-2xl border border-ink/5 bg-white shadow-[0_24px_48px_-16px_rgba(24,24,24,0.18)]"
              role="menu"
              aria-label={user.name}
            >
              {/* Header — avatar + name + email, ink background like the
                  image's top block */}
              <div className="flex items-center gap-3 bg-ink px-4 py-4">
                <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white/20">
                  <Image
                    src={user.avatarUrl ?? AVATAR_FALLBACK}
                    alt=""
                    fill
                    sizes="36px"
                    className="object-cover object-center"
                  />
                </span>
                <span className="min-w-0">
                  <span className="font-body block truncate text-sm font-semibold text-white">
                    {user.name}
                  </span>
                  <span className="font-body block truncate text-xs text-white/60">
                    {user.email}
                  </span>
                </span>
              </div>

              {/* Account rows — icon left, chevron right (image style) */}
              <div className="p-2">
                <p className="font-body px-2 pt-1 pb-1 text-xs font-medium uppercase tracking-widest text-ink/40">
                  {tMenu("account")}
</p>
                <ul>
                  {[
                    { icon: LayoutDashboard, key: "dashboard", href: `/${locale}/student` },
                    { icon: GraduationCap, key: "courses", href: `/${locale}/student/courses` },
                    { icon: BookOpen, key: "grades", href: `/${locale}/student/grades` },
                    { icon: CreditCard, key: "payments", href: `/${locale}/student/billing` },
                  ].map(({ icon: Icon, key, href }) => (
                    <li key={key}>
                      <Link
                        href={href}
                        onClick={() => setUserOpen(false)}
                        role="menuitem"
                        className="group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-ink/80 transition-colors hover:bg-primary-50"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            size={16}
                            strokeWidth={1.75}
                            className="text-ink/50 transition-colors group-hover:text-primary"
                            aria-hidden="true"
                          />
                          <span className="font-body text-sm">{tMenu(key)}</span>
                        </span>
                        <ChevronRight
                          size={14}
                          strokeWidth={2}
                          className="text-ink/30 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>

                {/* Sign out — separated by a divider, like the image */}
                <div className="my-2 h-px bg-ink/10" aria-hidden="true" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setUserOpen(false)}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-ink/80 transition-colors hover:bg-primary-50"
                >
                  <LogOut
                    size={16}
                    strokeWidth={1.75}
                    className="text-ink/50 transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <span className="font-body text-sm">{tMenu("signOut")}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
                            className="ink-fade-l absolute inset-y-0 left-0 w-[72%]"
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

      {/*
        No spacer: every (public) page starts with a dark hero section that
        the navbar overlays — transparent over the hero at the top of the
        page, filled once scrolled. Heroes keep py-24 so content clears the
        72px bar. A page that does NOT start with a hero must add its own
        top spacing.
      */}
    </>
  );
}
