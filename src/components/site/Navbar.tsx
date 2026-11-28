"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { BrandLogo } from "@/components/site/BrandLogo";
import { FlowLink } from "@/components/site/FlowLink";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { useI18n } from "@/lib/i18n/client";
import { headerLook, headerPlace, isDarkLook, type HeaderLook } from "@/lib/machines";
import { useEscape, useScrollLock } from "@/lib/overlay";

type NavLink = { href: string; key: "home" | "catalogue" | "guide" | "about" | "contact" };

// Labels come from the dictionary (t.nav), in the visitor's language
const LINKS: NavLink[] = [
  { href: "/", key: "home" },
  { href: "/catalogue", key: "catalogue" },
  { href: "/guide", key: "guide" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
];


/** The header's background and border for each look (lib/machines.ts, headerLook) */
const LOOK_CLASSES: Record<HeaderLook, string> = {
  clear: "border-transparent bg-transparent", // over a dark hero
  solid: "border-fg/10 bg-bg", // while the phone menu is open, to match the menu panel
  night: "border-white/10 bg-night/70 backdrop-blur-xl", // frosted night on a dark page
  frosted: "border-fg/10 bg-bg/80 backdrop-blur-xl",
};

/** Pages that open on a dark hero ([data-hero]), so the header starts transparent there (no white flash). */
const HERO_PAGES = ["/", "/about"];

/**
 * Header that reacts to the page:
 * - over a dark hero it is transparent with white text; once scrolled past, it turns frosted white,
 *   or frosted night on a dark page ([data-dark-page], the About page)
 * - it slides away while scrolling down and comes back on any scroll up (not on the catalogue,
 *   where the filter bar sits under it)
 * - a thin line along its bottom shows how far down the page you are
 * - links slide the page left or right depending on where you're going in the menu order
 */
export function Navbar({ brandName, waLink }: { brandName: string; waLink: string | null }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // Pages that open on a dark hero start transparent (no flash of a white bar on load)
  const [overHero, setOverHero] = useState(HERO_PAGES.includes(pathname));
  const [darkPage, setDarkPage] = useState(false);
  const [hidden, setHidden] = useState(false);
  const progressRef = useRef<HTMLSpanElement>(null);

  // A new page starts at the top: reset the header the moment the address changes, during render,
  // so clicking "Home" never fades through dark text on the black hero.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOverHero(HERO_PAGES.includes(pathname));
    setDarkPage(false);
    setHidden(false);
    // A new page (a link, or the browser's Back) never opens with the phone menu still covering it
    setOpen(false);
  }

  const autoHide = pathname !== "/catalogue";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // One passive scroll listener, throttled to animation frames. Only booleans go into state,
  // so the header re-renders only when its look actually changes; progress is written straight to the DOM.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      const over = !!hero && hero.getBoundingClientRect().bottom > 72;
      setOverHero((prev) => (prev === over ? prev : over));
      const onDark = !!document.querySelector("[data-dark-page]");
      setDarkPage((prev) => (prev === onDark ? prev : onDark));

      const dy = y - lastY;
      if (Math.abs(dy) > 6) {
        const hide = autoHide && dy > 0 && y > 200;
        setHidden((prev) => (prev === hide ? prev : hide));
        lastY = y;
      }

      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [autoHide, pathname]);

  // Full-screen phone menu: the page stays still behind it, and Escape closes it
  const closeMenu = useCallback(() => setOpen(false), []);
  useEscape(open, closeMenu);
  useScrollLock(open);

  // One look and one place at a time (lib/machines.ts): no flag combinations to reason about
  const look = headerLook({ menuOpen: open, overHero, darkPage });
  const place = headerPlace({ menuOpen: open, scrolledAway: hidden });
  const dark = isDarkLook(look); // white text over a dark backdrop

  return (
    <>
    <header
      style={{ viewTransitionName: "site-header" }}
      data-tone={dark ? "dark" : "light"}
      data-look={look}
      data-place={place}
      // Keyboard users tabbing into the header always see it
      onFocusCapture={() => setHidden(false)}
      className={`sticky top-0 z-40 border-b transition-[translate,background-color,border-color] ${
        place === "tucked" ? "-translate-y-full duration-200 ease-exit" : "translate-y-0 duration-300 ease-enter"
      } ${LOOK_CLASSES[look]}`}
    >
      {/* The full header from 1024px; below it (phones and tablets) the menu button, because at 768px the
          links, the language switch and Order don't fit (DESIGN.md, Revision 24) */}
      <nav aria-label={t.nav.main} className="mx-auto flex h-16 max-w-360 items-center justify-between gap-6 px-5 md:px-8 xl:px-12">
        {/* Logo lockup: round TP mark + name. The name is the link's accessible text. */}
        <FlowLink href="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
          <BrandLogo size={40} />
          <span className={`font-display text-xl uppercase transition-colors duration-200 sm:text-2xl ${dark ? "text-white" : "text-fg"}`}>
            {brandName}
          </span>
        </FlowLink>

        <div className="hidden h-full items-stretch gap-9 lg:flex">
          {LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <FlowLink
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`group/nav relative flex items-center text-[0.9375rem] font-medium transition-colors duration-150 ${
                  dark
                    ? active ? "text-white" : "text-white/70 hover:text-white"
                    : active ? "text-fg" : "text-fg-muted hover:text-fg"
                }`}
              >
                {t.nav[link.key]}
                {/* Underline: always on for the current page, grows in from the left on hover */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-4 h-0.5 origin-left rounded-full transition-transform duration-200 ease-enter ${
                    dark ? "bg-white" : "bg-primary"
                  } ${active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-100"}`}
                />
              </FlowLink>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {/* Wide screens: in the bar. Phones: in the menu, where there's room (see below). */}
          <div className="hidden lg:block">
            <LanguageSwitch dark={dark} />
          </div>
          {waLink && (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn hidden min-h-10 px-4 text-sm lg:inline-flex ${
                dark ? "bg-white text-fg hover:bg-primary hover:text-white" : "btn-primary"
              }`}
            >
              <WhatsAppIcon className="h-4 w-4" /> {t.nav.order}
            </a>
          )}
          <button
            type="button"
            className={`grid h-11 w-11 place-items-center rounded-full border transition-colors duration-150 lg:hidden ${
              dark ? "border-white/30" : "border-fg/15"
            }`}
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 h-0.5 w-5 transition-transform duration-200 ease-enter ${dark ? "bg-white" : "bg-fg"} ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute top-1.5 left-0 h-0.5 w-5 transition-opacity duration-150 ${dark ? "bg-white" : "bg-fg"} ${open ? "opacity-0" : ""}`} />
              <span className={`absolute left-0 h-0.5 w-5 transition-transform duration-200 ease-enter ${dark ? "bg-white" : "bg-fg"} ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </nav>

      {/* Scroll progress */}
      <span
        ref={progressRef}
        aria-hidden="true"
        // Width is set as transform: scaleX(…) by the scroll handler. No Tailwind scale-x class here:
        // in Tailwind v4 that's the separate `scale` property, which would multiply with it and stay at 0.
        style={{ transform: "scaleX(0)" }}
        className={`absolute inset-x-0 -bottom-px h-0.5 origin-left ${dark ? "bg-white/70" : "bg-primary"}`}
      />
      {/* A page on its way: a thin bar runs along the same edge (globals.css, .nav-pending) */}
      <span
        aria-hidden="true"
        className={`nav-pending pointer-events-none absolute inset-x-0 -bottom-px h-0.5 overflow-hidden ${dark ? "text-white" : "text-primary"}`}
      />
    </header>

      {/* Full-screen phone menu. It sits outside <header>: the header's slide (transform) and blur
          would otherwise trap this fixed panel inside the 64px bar. */}
      {open && (
        <div id="mobile-menu" data-state="open" className="ink-field grain enter-rise fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col px-5 pb-6 md:px-8 lg:hidden">
          <ul className="flex-1 pt-4">
            {LINKS.map((link, i) => (
              <li key={link.href} className="enter-rise border-b border-fg/12" style={{ "--i": i + 1 } as React.CSSProperties}>
                <FlowLink
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`flex items-center justify-between py-5 ${isActive(link.href) ? "text-fg" : "text-fg-muted"}`}
                >
                  <span className="text-h1">{t.nav[link.key]}</span>
                  {isActive(link.href) && <span aria-hidden="true" className="h-2.5 w-2.5 rotate-45 bg-primary" />}
                </FlowLink>
              </li>
            ))}
          </ul>
          {/* The language switch on phones */}
          <div className="enter-rise mb-4 flex items-center justify-between gap-4" style={{ "--i": 6 } as React.CSSProperties}>
            <span className="text-sm font-medium text-fg-muted">{t.language.group}</span>
            <LanguageSwitch />
          </div>
          {waLink && (
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp enter-rise w-full" style={{ "--i": 7 } as React.CSSProperties}>
              <WhatsAppIcon className="h-5 w-5" /> {t.nav.orderOnWhatsApp}
            </a>
          )}
        </div>
      )}
    </>
  );
}
