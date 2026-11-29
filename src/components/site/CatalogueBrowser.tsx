"use client";

import { useDeferredValue, useEffect, useLayoutEffect, useReducer, useRef, useTransition } from "react";
import { SearchIcon, WhatsAppIcon } from "@/components/icons";
import { ProductGrid } from "@/components/site/ProductCard";
import { childrenOf, topLevel, withChildren } from "@/lib/categories";
import { useI18n } from "@/lib/i18n/client";
import { designsInView, viewQuery } from "@/lib/catalogue";
import { takeLastDesign, takeReturn } from "@/lib/flow";
import { BROWSE_PAGE, browse, paging, startBrowse } from "@/lib/machines";
import type { Category, ProductSummary } from "@/lib/types";

type Place = { key: string; limit: number; autoLoads: number; scrollY: number };

/** Remembers where the visitor was in one catalogue view (this tab only) */
function rememberPlace(place: Place) {
  try {
    sessionStorage.setItem(place.key, JSON.stringify(place));
  } catch {}
}

/** Where the visitor was in this view, but only when they have just come back to the catalogue */
function recallPlace(key: string): Place | null {
  if (!takeReturn("/catalogue")) return null;
  try {
    const place = JSON.parse(sessionStorage.getItem(key) ?? "null") as Place | null;
    return place && place.scrollY > 0 ? place : null;
  } catch {
    return null;
  }
}

/**
 * The catalogue, filtered instantly in the browser: category chips, series tabs under a category
 * that has sub-categories (Jerseys > Sport / Batch / Batik Series), and search-as-you-type, with no
 * page reloads. The address bar follows along (?category=…&q=…), so a filtered view can be shared
 * or bookmarked, and the server renders the same view when it's opened.
 * Only the first 24 matching cards are drawn; the rest arrive in batches as you scroll, so a
 * catalogue of hundreds of designs stays light (DESIGN.md, Revision 11).
 * State: category + search + pages, in one machine (lib/machines.ts, browse): a new category or
 * search always starts again from the first page. On the page as section[data-paging].
 */
export function CatalogueBrowser({
  products,
  categories,
  initialCategory,
  initialQuery,
  waLink,
}: {
  products: ProductSummary[];
  categories: Pick<Category, "id" | "name" | "slug" | "parent_id">[];
  initialCategory: string;
  initialQuery: string;
  waLink: string | null;
}) {
  const { t } = useI18n();
  const [state, send] = useReducer(browse, undefined, () => startBrowse(initialCategory, initialQuery));
  const { category, query, limit } = state;
  const [, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Plain derivations: filtering a few hundred summaries takes well under a millisecond
  const tops = topLevel(categories);
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const byId = new Map(categories.map((c) => [c.id, c]));

  // Products per category; a category with sub-categories counts theirs too (Jerseys = all series)
  const own = new Map<string, number>();
  for (const p of products) if (p.category?.id) own.set(p.category.id, (own.get(p.category.id) ?? 0) + 1);
  const count = (id: string) => withChildren(categories, id).reduce((n, cid) => n + (own.get(cid) ?? 0), 0);

  // The chosen category, and the top-level category whose series show as tabs
  const activeCategory = bySlug.get(category);
  const activeParent = activeCategory?.parent_id ? byId.get(activeCategory.parent_id) : activeCategory;
  const allSeries = activeParent ? childrenOf(categories, activeParent.id) : [];
  // Empty categories and series aren't offered: a chip that leads to nothing is a dead end
  // (DESIGN.md, Revision 25). One the visitor opened by its link still shows, so they see where they are.
  const offered = (c: { id: string; slug: string }) => count(c.id) > 0 || c.slug === category || c.id === activeParent?.id;
  const series = allSeries.filter(offered);

  // Typing stays instant: the filtering follows a beat behind the keystrokes. The same rule as the
  // design page's previous / next (lib/catalogue.ts), so "next" is always the next card here.
  const deferredQuery = useDeferredValue(query);
  const q = deferredQuery.trim().toLowerCase();
  const visible = designsInView(products, categories, { category, query: deferredQuery }, { categoryId: (p) => p.category?.id, name: (p) => p.name });
  // Each card tells its design page which list it came from
  const from = viewQuery({ category, query: deferredQuery });
  const shown = visible.slice(0, limit);
  // How the rest arrive: done · auto (as you scroll) · manual ("Show more")
  const pages = paging(state, visible.length);

  // ---------- Back to where you were (DESIGN.md, Revision 16) ----------
  // Leaving the catalogue remembers how far down this view the visitor was, and how many designs
  // were loaded. Coming back (the product page's breadcrumb, a "back" link, or the browser's
  // Back) puts both back; opening the catalogue fresh from the menu starts at the top as usual.
  const placeKey = `turboprint:catalogue:${category}|${query.trim()}`;
  const place = useRef<Place>({ key: placeKey, limit, autoLoads: state.autoLoads, scrollY: 0 });
  useEffect(() => {
    place.current.key = placeKey;
    place.current.limit = limit;
    place.current.autoLoads = state.autoLoads;
  }, [placeKey, limit, state.autoLoads]);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        // Only while the catalogue is the page: on the way to a design, the router may scroll the
        // new page to the top before the catalogue has closed (vinext does), and that 0 isn't
        // where the visitor was
        if (window.location.pathname === "/catalogue") place.current.scrollY = window.scrollY;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const saved = place.current;
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      rememberPlace(saved);
    };
  }, []);
  // The catalogue puts the visitor back in place itself (here), so the browser mustn't also restore
  // its own memory of the scroll: it would glide the page back over the card brought into view.
  // Only while the catalogue is open; every other page keeps the browser's own restoring.
  useEffect(() => {
    const before = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = before;
    };
  }, []);
  const pendingScroll = useRef<{ limit: number; scrollY: number; slug: string | null } | null>(null);
  useEffect(() => {
    const last = takeLastDesign();
    const back = recallPlace(placeKey);
    if (!back) return;
    // The visitor may have stepped through several designs (previous / next, Revision 26): make sure
    // the one they ended on is loaded, so its card can be brought into view
    const at = last ? visible.findIndex((p) => p.slug === last) : -1;
    const needed = at >= 0 ? Math.ceil((at + 1) / BROWSE_PAGE) * BROWSE_PAGE : 0;
    const restoreLimit = Math.max(back.limit, needed);
    pendingScroll.current = { limit: restoreLimit, scrollY: back.scrollY, slug: at >= 0 ? last : null };
    send({ type: "restore", limit: restoreLimit, autoLoads: back.autoLoads });
    // Only once, when the catalogue first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The jump waits until the restored designs are really drawn (the page is tall enough to reach
  // the old place), and happens before that frame is painted, so nothing visibly moves
  useLayoutEffect(() => {
    const target = pendingScroll.current;
    if (!target || limit < target.limit) return;
    pendingScroll.current = null;
    window.scrollTo({ top: target.scrollY, behavior: "instant" });
    // The design they ended on: if its card isn't on screen there, bring it to the middle
    const slug = target.slug;
    if (!slug) return;
    const bring = () => {
      const card = [...document.querySelectorAll<HTMLAnchorElement>("section[data-paging] a[href^='/products/']")].find(
        (a) => a.pathname === `/products/${slug}`,
      );
      const box = card?.getBoundingClientRect();
      if (card && box && (box.top < 96 || box.bottom > window.innerHeight)) card.scrollIntoView({ block: "center", behavior: "instant" });
    };
    bring();
    // The router (vinext) or the browser may put back its own memory of the scroll a moment later.
    // Once scrolling settles, check again, for 1.5s, unless the visitor has started scrolling themselves.
    let settle = 0;
    const onScroll = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(bring, 120);
    };
    const done = () => {
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onScroll);
      for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(type, done);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(type, done, { passive: true });
    window.setTimeout(done, 1500);
  });

  // The next batch arrives as the "Show more" button nears the screen (the first few times)
  useEffect(() => {
    const el = moreRef.current;
    if (!el || pages !== "auto") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        startTransition(() => send({ type: "more", auto: true }));
      },
      { rootMargin: "0px 0px 600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pages, limit, visible.length, category, q]);

  // On narrow screens the chip and tab rows scroll sideways: keep the chosen one in view
  useEffect(() => {
    for (const row of [chipsRef.current, tabsRef.current]) {
      const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!row || !on || row.scrollWidth <= row.clientWidth) continue;
      const left = on.offsetLeft - row.offsetLeft;
      if (left < row.scrollLeft || left + on.offsetWidth > row.scrollLeft + row.clientWidth) {
        row.scrollTo({ left: Math.max(0, left - 20), behavior: "smooth" });
      }
    }
  }, [category]);

  // Keep the address in sync without reloading (Next.js picks up native history changes)
  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    const next = params.size ? `/catalogue?${params}` : "/catalogue";
    if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, "", next);
  }, [category, query]);

  // Press "/" anywhere to jump to the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const chip = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${
      active ? "bg-fg text-white" : "bg-white text-fg-muted ring-1 ring-fg/12 hover:text-fg hover:ring-fg/35"
    }`;

  const pick = (slug: string) => startTransition(() => send({ type: "category", slug }));
  const search = (value: string) => send({ type: "search", query: value });

  // Series tabs: quieter than the category chips, with an underline for the chosen one
  const tab = (active: boolean) =>
    `relative inline-flex min-h-10 shrink-0 items-center gap-2 px-1 text-sm font-semibold transition-colors duration-150 after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:rounded-full after:bg-fg after:transition-transform after:duration-200 after:ease-enter ${
      active ? "text-fg after:scale-x-100" : "text-fg-muted after:scale-x-0 hover:text-fg"
    }`;

  return (
    <>
      <header className="mx-auto max-w-[1440px] px-5 pt-14 md:px-8 lg:pt-20 xl:px-12">
        {/* Inside a series, the parent category stands above the title */}
        <p className="text-fg-subtle">{activeCategory?.parent_id && activeParent ? activeParent.name : t.catalogue.eyebrow}</p>
        {/* Title follows the chosen category; keyed so it re-runs its entrance when it changes */}
        <h1 key={activeCategory?.slug ?? "all"} className="text-display enter-rise mt-2">
          {activeCategory?.name ?? t.catalogue.allDesigns}
        </h1>
        <p className="mt-5 max-w-[52ch] text-lg text-fg-muted">
          {t.catalogue.intro}
        </p>
      </header>

      {/* Filter bar: sticks under the navbar while you browse */}
      <div className="sticky top-16 z-30 mt-10 border-y border-fg/10 bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-3 md:px-8 lg:flex-row lg:items-center lg:justify-between xl:px-12">
          <div ref={chipsRef} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:px-0" role="group" aria-label={t.catalogue.byCategory}>
            <button type="button" aria-pressed={!category} onClick={() => pick("")} className={chip(!category)}>
              {t.catalogue.all} <span className="tabular-nums opacity-80">{products.length}</span>
            </button>
            {tops.filter(offered).map((c) => {
              // A category stays highlighted while one of its series is chosen
              const on = activeParent?.id === c.id;
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => pick(c.slug)} className={chip(on)}>
                  {c.name} <span className="tabular-nums opacity-80">{count(c.id)}</span>
                </button>
              );
            })}
          </div>

          <div role="search" className="relative lg:w-80">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => {
                search(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                search("");
              }}
              placeholder={t.catalogue.search}
              aria-label={t.catalogue.search}
              className="h-11 w-full rounded-full border border-fg/15 bg-white pr-16 pl-10 text-base text-fg transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  search("");
                  searchRef.current?.focus();
                }}
                aria-label={t.catalogue.clearSearch}
                className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-fg-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-fg/15 px-1.5 text-xs text-fg-subtle lg:block">/</kbd>
            )}
          </div>
        </div>

        {/* Series tabs: only under a category that has sub-categories (e.g. Jerseys) */}
        {activeParent && series.length > 0 && (
          <div className="border-t border-fg/8">
            <div
              key={activeParent.id}
              ref={tabsRef}
              role="group"
              aria-label={t.catalogue.bySeries(activeParent.name)}
              className="mx-auto flex max-w-[1440px] animate-[fade-in_200ms_var(--ease-enter)] gap-6 overflow-x-auto px-5 [scrollbar-width:none] md:px-8 xl:px-12"
            >
              <button type="button" aria-pressed={category === activeParent.slug} onClick={() => pick(activeParent.slug)} className={tab(category === activeParent.slug)}>
                {t.catalogue.allOf(activeParent.name)} <span className="tabular-nums opacity-80">{count(activeParent.id)}</span>
              </button>
              {series.map((s) => (
                <button key={s.id} type="button" aria-pressed={category === s.slug} onClick={() => pick(s.slug)} className={tab(category === s.slug)}>
                  {s.name} <span className="tabular-nums opacity-80">{count(s.id)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <section
        className="mx-auto max-w-[1440px] px-5 pt-8 pb-8 md:px-8 xl:px-12"
        aria-label={t.catalogue.designs}
        data-paging={pages}
        data-shown={shown.length}
        data-total={visible.length}
      >
        {/* Announced to screen readers as the results change */}
        <p className="text-sm text-fg-muted" aria-live="polite">
          {q ? t.catalogue.countMatching(visible.length, query.trim()) : t.catalogue.count(visible.length)}
        </p>

        <div className="mt-6">
          {visible.length > 0 ? (
            // Keyed by category so switching category plays a short fade; typing doesn't
            <div key={category || "all"} className="animate-[fade-in_200ms_var(--ease-enter)]">
              {/* The first row loads straight away; each design is an h2 under the page's h1 */}
              <ProductGrid products={shown} eagerFirst={4} heading={2} from={from} />
              {shown.length < visible.length && (
                <div className="mt-12 flex flex-col items-center gap-3">
                  <p className="text-sm text-fg-muted tabular-nums">
                    {t.catalogue.showing(shown.length, visible.length)}
                  </p>
                  <button
                    ref={moreRef}
                    type="button"
                    onClick={() => startTransition(() => send({ type: "more", auto: false }))}
                    className="btn btn-secondary"
                  >
                    {t.catalogue.showMore}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[1.25rem] border border-dashed border-fg/20 px-6 py-16 text-center">
              <p className="text-h2">{t.catalogue.noneTitle}</p>
              <p className="mx-auto mt-3 max-w-[44ch] text-fg-muted">
                {t.catalogue.noneText}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    search("");
                    pick("");
                  }}
                  className="btn btn-secondary"
                >
                  {t.catalogue.showAll}
                </button>
                {waLink && (
                  <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                    <WhatsAppIcon className="h-5 w-5" /> {t.catalogue.askOnWhatsApp}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
