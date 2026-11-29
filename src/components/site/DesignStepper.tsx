"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import { ArrowIcon } from "@/components/icons";
import { FlowLink } from "@/components/site/FlowLink";
import { noteLastDesign } from "@/lib/flow";
import { useI18n } from "@/lib/i18n/client";

export type Neighbour = { href: string; name: string; cover: string | null } | null;
type Way = "previous" | "next";

// ---------- Quick presses wait their turn ----------
// A step pressed while the last one is still on its way (its page loading, or sliding in) would be
// dropped by the browser mid-slide, so → → → would only move once. Instead it waits, then steps
// from the design that has just arrived. Module-level: each design's page mounts its own stepper.
const links: Record<Way, HTMLAnchorElement | null> = { previous: null, next: null };
let waiting: { way: Way; count: number } | null = null;
let steppedAt = 0; // when the last step left (cleared when the next design's stepper mounts)
let watching = false;
let letThrough = false;

function busy() {
  const html = document.documentElement;
  let sliding = false;
  try {
    sliding = html.matches(":active-view-transition");
  } catch {}
  return sliding || html.hasAttribute("data-navigating") || (steppedAt > 0 && Date.now() - steppedAt < 8000);
}

function go(link: HTMLAnchorElement) {
  steppedAt = Date.now();
  letThrough = true;
  link.click();
  letThrough = false;
}

function queue(way: Way) {
  waiting = waiting?.way === way ? { way, count: waiting.count + 1 } : { way, count: 1 };
  if (watching) return;
  watching = true;
  const tick = () => {
    if (!waiting) return void (watching = false);
    if (busy()) return void requestAnimationFrame(tick);
    const link = links[waiting.way];
    if (!link) {
      waiting = null; // the first or last design: nothing further that way
      watching = false;
      return;
    }
    waiting = waiting.count > 1 ? { ...waiting, count: waiting.count - 1 } : null;
    go(link);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** A press of an arrow or a key: step now, or after the step already on its way */
function step(way: Way) {
  const link = links[way];
  if (!busy() && link) go(link);
  else if (busy()) queue(way);
}

// ← and → step through the designs. One listener for the whole visit, not one per design: while
// the next design slides in, React holds back the new page's effects, so a listener set up by each
// stepper would be missing just when quick presses come in.
let mounted = 0;
let listening = false;
function onKey(e: KeyboardEvent) {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  // Only on a design's page, or while a step is on its way to the next one
  if (mounted === 0 && !(steppedAt > 0 && Date.now() - steppedAt < 8000)) return;
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role=slider], [role=radiogroup], [role=tablist]")) return;
  // A photo full screen (its arrows browse photos) or any other dialog keeps the keys
  if (document.querySelector('[data-gallery][data-state="fullscreen"], [role="dialog"]')) return;
  const way: Way = e.key === "ArrowLeft" ? "previous" : "next";
  if (!links[way] && !busy()) return;
  e.preventDefault();
  step(way);
}

/**
 * Previous / next design on a design's page (DESIGN.md, Revision 26), so the visitor can keep
 * browsing without going back to the catalogue each time. It steps through the list they were
 * browsing (`list`: a series, all designs, or their search results), in catalogue order.
 *
 * - Square 44px arrows. Hovering one, or reaching it with the keyboard, shows where it goes: the
 *   design's photo and name, with its key (← or →). On touch screens a tap goes straight there.
 * - ← and → step too, except while typing or with a photo full screen (there they browse photos).
 * - Both neighbours are fetched quietly in advance, so a step is instant, and the page slides the
 *   way it goes (previous right, next left).
 * - A step replaces this page in the history, so Back returns to the catalogue rather than
 *   through every design seen, and the catalogue brings the last design's card into view.
 * - At either end the arrow is shown faint and does nothing; the counter says where you are.
 */
export function DesignStepper({
  slug,
  previous,
  next,
  position,
  total,
  list,
}: {
  slug: string;
  previous: Neighbour;
  next: Neighbour;
  position: number;
  total: number;
  list: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const previousRef = useRef<HTMLAnchorElement>(null);
  const nextRef = useRef<HTMLAnchorElement>(null);

  // This design has arrived: the catalogue brings its card into view when the visitor goes back,
  // and any quick press waiting its turn may now step from here
  useEffect(() => {
    noteLastDesign(slug);
    steppedAt = 0;
  }, [slug]);
  // The arrows of the design on screen now, for a waiting press to use
  useEffect(() => {
    const mine = { previous: previousRef.current, next: nextRef.current };
    links.previous = mine.previous;
    links.next = mine.next;
    return () => {
      if (links.previous === mine.previous && links.next === mine.next) {
        links.previous = null;
        links.next = null;
      }
    };
  });

  // Fetch both neighbours once this page has settled, so stepping feels instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const n of [next, previous]) {
        try {
          if (n) router.prefetch(n.href);
        } catch {}
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [next, previous, router]);

  // ← and → (the one listener above; this counts the design pages on screen)
  useEffect(() => {
    mounted++;
    if (!listening) {
      document.addEventListener("keydown", onKey);
      listening = true;
    }
    return () => {
      mounted--;
    };
  }, []);

  return (
    <nav aria-label={t.product.browse(list)} className="flex shrink-0 items-center gap-1.5">
      <Step to={previous} way="previous" linkRef={previousRef} label={t.product.previousDesign} list={list} />
      <p className="min-w-16 text-center text-sm font-medium text-fg-muted tabular-nums">
        <span aria-hidden="true">
          {position} / {total}
        </span>
        <span className="sr-only">{t.product.position(position, total, list)}</span>
      </p>
      <Step to={next} way="next" linkRef={nextRef} label={t.product.nextDesign} list={list} />
    </nav>
  );
}

function Step({
  to,
  way,
  linkRef,
  label,
  list,
}: {
  to: Neighbour;
  way: "previous" | "next";
  linkRef: RefObject<HTMLAnchorElement | null>;
  label: string;
  list: string;
}) {
  const { t } = useI18n();
  const icon = <ArrowIcon className={`h-4.5 w-4.5 ${way === "previous" ? "rotate-180" : ""}`} />;
  const key = way === "previous" ? "←" : "→";

  // The first or last design: nothing to step to (the counter already says so)
  if (!to) {
    return (
      <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full border border-fg/8 text-fg/25">
        {icon}
      </span>
    );
  }

  return (
    <span className="group relative">
      <FlowLink
        ref={linkRef}
        href={to.href}
        replace
        intent
        // Previous slides the page right, next slides it left, whatever the menu order says
        transitionTypes={[way === "previous" ? "nav-back" : "nav-forward"]}
        // A click while the last step is still on its way waits its turn (see queue above)
        onClick={(e) => {
          if (letThrough) return;
          if (busy()) {
            e.preventDefault();
            queue(way);
          } else steppedAt = Date.now();
        }}
        aria-label={`${label}: ${to.name}`}
        aria-keyshortcuts={way === "previous" ? "ArrowLeft" : "ArrowRight"}
        className="grid h-11 w-11 place-items-center rounded-full border border-fg/15 text-fg transition-colors duration-150 hover:bg-fg hover:text-white"
      >
        {icon}
      </FlowLink>
      {/* Where it goes: shown on hover and keyboard focus (a tap on a phone goes straight there).
          The link's own name says the same to screen readers. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full right-0 z-20 mt-2 flex w-64 translate-y-1 items-center gap-3 rounded-2xl bg-white p-2 pr-3 opacity-0 shadow-[0_12px_32px_-12px_rgb(11_13_20/0.35)] ring-1 ring-fg/10 transition-[opacity,translate] duration-150 ease-enter group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
      >
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
          {to.cover && <Image src={to.cover} alt="" fill sizes="56px" className="object-contain" />}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-fg-subtle">
            {label}
            <kbd className="rounded border border-fg/15 px-1 font-sans text-[0.6875rem] leading-4 text-fg-muted">{key}</kbd>
          </span>
          <span className="block truncate text-sm font-semibold text-fg">{to.name}</span>
          <span className="block truncate text-xs text-fg-subtle">{t.product.inList(list)}</span>
        </span>
      </span>
    </span>
  );
}
