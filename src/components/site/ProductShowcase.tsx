"use client";

import Image from "next/image";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowIcon, WhatsAppIcon } from "@/components/icons";
import { FlowLink } from "@/components/site/FlowLink";
import { ZoomLens } from "@/components/site/ZoomLens";
import { useI18n } from "@/lib/i18n/client";
import { PEEK_CLOSED, peek, rowMotion } from "@/lib/machines";
import { useScrollLock } from "@/lib/overlay";
import type { Product } from "@/lib/types";
import { designIntro, imageUrl, orderMessage } from "@/lib/utils";

const EASE_ENTER = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_EXIT = "cubic-bezier(0.7, 0, 0.84, 0)";
const DRIFT = 36; // px per second when nobody is touching the row
const EASE_SPEED = 0.3; // seconds: how softly the drift slows to a stop and picks up again
const SCROLL_PUSH = 5; // px/s of extra speed per px the page is scrolled
const SCROLL_MAX = 700; // px/s: the most a scroll can add
const EASE_PUSH = 0.15; // seconds: how softly that extra speed builds (no lurch)

type Motion = {
  x: number; // current offset of the row (px, negative = moved left)
  speed: number; // current drift (px/s), eased toward DRIFT or 0
  inertia: number; // px/s left over from a flick, fades out
  push: number; // px/s asked for by scrolling the page; fades out
  boost: number; // px/s actually added: eases toward push, so the row follows the scroll smoothly
  half: number; // exact width of one copy of the list, for the seamless wrap
  hover: boolean;
  focus: boolean;
  suppressClick: boolean;
  drag: null | { lastX: number; lastT: number; moved: number; v: number; id: number; captured: boolean };
};

/**
 * Best sellers (DESIGN.md, Revisions 10 and 11): a slow, endless row of large poster tiles on a studio floor.
 * - drifts by itself; scrolling the page pushes it along (the push builds and fades smoothly)
 * - slows softly to a stop under the mouse or keyboard focus, then picks up again
 * - the tile under the mouse (or keyboard focus) pops out and the others fade back
 * - drag it with the mouse or flick it with a finger (it keeps gliding, then settles)
 * - clicking a tile pulls it forward into a glass frame
 * The motion runs in one animation-frame loop that writes the position straight to the DOM,
 * and only while the row is on screen. With reduced motion it stays still (dragging still works).
 */
export function ProductShowcase({ products, phone, brandName }: { products: Product[]; phone: string | null; brandName: string }) {
  const { t } = useI18n();
  // The close-up: closed · open · closing (lib/machines.ts, peek)
  const [peekState, send] = useReducer(peek, PEEK_CLOSED);
  const isOpen = peekState.phase === "open";
  // The photos load just before the row comes into view, so none pops in while it moves
  const [near, setNear] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const motion = useRef<Motion>({
    x: 0, speed: 0, inertia: 0, push: 0, boost: 0, half: 0, hover: false, focus: false, suppressClick: false, drag: null,
  });

  // Repeat the list so the row is always wider than the screen, then double it for a seamless loop
  const base: Product[] = [];
  while (products.length > 0 && base.length < 8) base.push(...products);
  const loop = [...base, ...base];

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(rail);
    return () => io.disconnect();
  }, []);

  // ---------- The row's motion loop ----------
  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    if (!rail || !track) return;
    const m = motion.current;
    const calmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    // One copy's exact width: where the second copy starts (fractional pixels, so the wrap never jumps)
    const measure = () => {
      const copy = track.children[track.children.length / 2] as HTMLElement | undefined;
      m.half = copy ? copy.getBoundingClientRect().left - track.getBoundingClientRect().left : 0;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(track);

    let frame = 0;
    let last = performance.now();
    let onScreen = true;
    let shownMotion = "";

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!m.drag) {
        const target = calmQuery.matches || m.hover || m.focus ? 0 : DRIFT;
        m.speed += (target - m.speed) * (1 - Math.exp(-dt / EASE_SPEED));
        m.boost += (m.push - m.boost) * (1 - Math.exp(-dt / EASE_PUSH));
        m.x += (m.inertia - m.speed - m.boost) * dt;
        m.inertia *= Math.pow(0.03, dt); // a flick fades out over about a second
        m.push *= Math.pow(0.05, dt); // a scroll's push fades out over about a second
        if (Math.abs(m.inertia) < 1) m.inertia = 0;
        if (m.push < 1) m.push = 0;
      }
      if (m.half > 0) {
        while (m.x <= -m.half) m.x += m.half;
        while (m.x > 0) m.x -= m.half;
      }
      track.style.transform = `translate3d(${m.x.toFixed(2)}px, 0, 0)`;
      // What the row is doing, for CSS, tests and agents (lib/machines.ts, rowMotion)
      const mode = rowMotion({ reducedMotion: calmQuery.matches, dragging: !!m.drag?.captured, inertia: m.inertia, held: m.hover || m.focus, speed: m.speed });
      if (mode !== shownMotion) rail.dataset.motion = shownMotion = mode;
      frame = onScreen ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
    });
    visibility.observe(rail);

    // Scrolling the page pushes the row along with it, building up and fading out smoothly
    let lastScrollY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (onScreen && !calmQuery.matches) m.push = Math.min(SCROLL_MAX, m.push + Math.abs(y - lastScrollY) * SCROLL_PUSH);
      lastScrollY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    start();
    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // ---------- Drag / flick ----------
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const m = motion.current;
    m.inertia = 0;
    m.drag = { lastX: e.clientX, lastT: e.timeStamp, moved: 0, v: 0, id: e.pointerId, captured: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const m = motion.current;
    const d = m.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.lastX;
    d.moved += Math.abs(dx);
    // Only take over the pointer once it's clearly a drag, so a normal click still opens a tile
    if (!d.captured && d.moved > 6) {
      railRef.current?.setPointerCapture(e.pointerId);
      d.captured = true;
    }
    if (d.captured) {
      m.x += dx;
      d.v = (dx / Math.max(1, e.timeStamp - d.lastT)) * 1000;
    }
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
  };
  const endDrag = () => {
    const m = motion.current;
    if (m.drag?.captured) {
      m.inertia = Math.max(-2500, Math.min(2500, m.drag.v));
      m.suppressClick = true;
    }
    m.drag = null;
  };

  // Keyboard: keep the focused tile on screen
  const onFocusTile = (el: HTMLElement) => {
    const rail = railRef.current;
    if (!rail) return;
    const m = motion.current;
    m.focus = true;
    const r = rail.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    if (t.left < r.left + 20) m.x += r.left + 20 - t.left;
    else if (t.right > r.right - 20) m.x -= t.right - (r.right - 20);
  };

  // ---------- Pulled-forward view ----------
  const open = (index: number, el: HTMLButtonElement) => {
    originRef.current = el;
    send({ type: "open", index: index % products.length });
  };

  // Fly the card from the clicked tile to the centre (FLIP), each time it opens (not when stepping)
  useEffect(() => {
    if (!isOpen) return;
    const card = cardRef.current;
    const from = originRef.current?.getBoundingClientRect();
    closeRef.current?.focus();
    if (!card || !from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = card.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    card.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`, opacity: 0.6 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 400, easing: EASE_ENTER },
    );
  }, [isOpen]);

  // Only an open close-up can close; while it flies back to its tile, Escape and clicks do nothing more
  const close = useCallback(() => {
    if (!isOpen) return;
    const card = cardRef.current;
    const back = originRef.current?.getBoundingClientRect();
    const finish = () => {
      send({ type: "closed" });
      originRef.current?.focus();
    };
    if (!card || !back || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    send({ type: "close" });
    const to = card.getBoundingClientRect();
    const dx = back.left + back.width / 2 - (to.left + to.width / 2);
    const dy = back.top + back.height / 2 - (to.top + to.height / 2);
    card
      .animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(${back.width / to.width})`, opacity: 0 },
        ],
        { duration: 300, easing: EASE_EXIT, fill: "forwards" },
      )
      .finished.then(finish, finish);
  }, [isOpen]);

  const step = useCallback((by: 1 | -1) => send({ type: "step", by, count: products.length }), [products.length]);

  // Keyboard while open: Escape closes (even while the card is still flying in), arrows step
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, close, step]);
  // The page stays still behind the close-up, until it has fully closed
  useScrollLock(peekState.phase !== "closed");

  const product = peekState.phase === "closed" ? null : products[peekState.index];
  const closing = peekState.phase === "closing";
  const waLink =
    product && phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(
          orderMessage(designIntro(brandName, product.name)),
        )}`
      : null;

  return (
    <>
      {/* The moving row on a studio floor that fades into the page at the top and bottom.
          Tiles fade in and out at the screen edges. The mouse slows it to a stop. */}
      <div
        ref={railRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={(e) => (motion.current.hover = e.pointerType === "mouse")}
        onPointerLeave={() => (motion.current.hover = false)}
        onClickCapture={(e) => {
          if (!motion.current.suppressClick) return;
          e.preventDefault();
          e.stopPropagation();
          motion.current.suppressClick = false;
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) motion.current.focus = false;
        }}
        className="showcase-rail relative isolate cursor-grab touch-pan-y overflow-hidden pt-14 pb-12 select-none active:cursor-grabbing sm:pt-20 sm:pb-16"
      >
        <div aria-hidden="true" className="showcase-floor studio-backdrop" />
        <div className="showcase-edges">
          {/* No gap or padding on the list itself: each tile carries its own space on the right,
              so one copy is exactly half the list and the loop wraps without a jump */}
          <ul ref={trackRef} className="flex w-max will-change-transform">
            {loop.map((p, i) => {
              const cover = p.images?.[0];
              const copy = i >= base.length; // second half only exists for the seamless loop
              return (
                <li key={`${p.id}-${i}`} aria-hidden={copy || undefined} className="shrink-0 pr-5 sm:pr-8">
                  <button
                    type="button"
                    tabIndex={copy ? -1 : 0}
                    onClick={(e) => open(i % base.length, e.currentTarget)}
                    onFocus={(e) => onFocusTile(e.currentTarget)}
                    className="showcase-tile block w-[74vw] text-left sm:w-[clamp(17rem,34vw,27rem)]"
                  >
                    <span className="showcase-poster relative block aspect-square overflow-hidden rounded-[1.5rem] bg-white">
                      {cover ? (
                        <Image
                          src={imageUrl(cover)}
                          alt=""
                          fill
                          draggable={false}
                          loading={near ? "eager" : "lazy"}
                          sizes="(min-width: 1280px) 432px, (min-width: 640px) 34vw, 74vw"
                          // Fills the square. Most posters are square; the few slightly wider ones
                          // lose a sliver of frame on the right, never the code on the left.
                          className="object-cover object-left"
                        />
                      ) : (
                        <span className="grid h-full place-items-center p-5 text-center">
                          <span className="text-h2 text-fg/70">{p.name}</span>
                        </span>
                      )}
                      {p.badge && (
                        <span className="absolute top-4 left-4 rounded-full bg-fg px-2.5 py-1 text-xs font-semibold text-white">
                          {p.badge}
                        </span>
                      )}
                      {/* Mouse only: a cue that the tile opens */}
                      <span aria-hidden="true" className="showcase-cue absolute right-4 bottom-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-fg shadow-sm">
                        {t.showcase.cue}
                      </span>
                    </span>
                    <span className="mt-4 block px-1">
                      {p.category?.name && <span className="block text-sm text-fg-subtle">{p.category.name}</span>}
                      <span className="mt-0.5 block truncate text-lg leading-snug font-semibold text-fg">{p.name}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Pulled-forward view, rendered at the top of the page so no section can clip it */}
      {product && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          data-state={peekState.phase}
          className={`fixed inset-0 z-60 grid place-items-center p-4 transition-[background-color,backdrop-filter] duration-300 sm:p-8 ${
            closing ? "bg-bg/0 backdrop-blur-0" : "bg-bg/55 backdrop-blur-xl"
          }`}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div
            ref={cardRef}
            className="glass-frame grid max-h-[calc(100svh-2rem)] w-full max-w-4xl overflow-y-auto rounded-[1.75rem] md:grid-cols-[1.1fr_1fr] md:overflow-hidden"
          >
            <div className="studio-backdrop relative aspect-square md:aspect-auto md:min-h-120">
              {product.images?.[0] ? (
                // Hover with a mouse to magnify part of the design
                <ZoomLens key={product.id} src={imageUrl(product.images[0])} fit="contain" imgClassName="p-8 sm:p-12">
                  <Image
                    src={imageUrl(product.images[0])}
                    alt={product.name}
                    fill
                    sizes="(min-width: 768px) 460px, 90vw"
                    className="animate-[fade-in_300ms_var(--ease-enter)] object-contain p-8 drop-shadow-[0_28px_30px_rgb(11_13_20/0.25)] sm:p-12"
                  />
                </ZoomLens>
              ) : (
                <div key={product.id} className="grid h-full animate-[fade-in_300ms_var(--ease-enter)] place-items-center p-8 text-center text-fg-muted">
                  {t.showcase.photoSoon}
                </div>
              )}
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-fg-subtle tabular-nums">
                  {peekState.phase !== "closed" && t.showcase.position(peekState.index + 1, products.length)}
                </span>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label={t.showcase.close}
                  className="grid h-11 w-11 place-items-center rounded-full border border-fg/15 transition-colors duration-150 hover:bg-fg hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <div key={product.id} className="mt-8 animate-[fade-in_300ms_var(--ease-enter)]">
                {product.category?.name && <p className="text-sm text-fg-subtle">{product.category.name}</p>}
                <h3 className="text-h1 mt-2">{product.name}</h3>
                {product.description && (
                  <p className="mt-4 line-clamp-4 leading-relaxed text-fg-muted">{product.description}</p>
                )}
              </div>

              <div className="mt-auto flex flex-col gap-3 pt-8">
                <FlowLink href={`/products/${product.slug}`} intent className="btn btn-primary">
                  {t.showcase.viewDesign}
                </FlowLink>
                {waLink && (
                  <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                    <WhatsAppIcon className="h-5 w-5" /> {t.showcase.orderOnWhatsApp}
                  </a>
                )}
                {products.length > 1 && (
                  <div className="mt-2 flex justify-between">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label={t.showcase.previous}
                      className="grid h-11 w-11 rotate-180 place-items-center rounded-full border border-fg/15 transition-colors duration-150 hover:bg-fg hover:text-white"
                    >
                      <ArrowIcon />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label={t.showcase.next}
                      className="grid h-11 w-11 place-items-center rounded-full border border-fg/15 transition-colors duration-150 hover:bg-fg hover:text-white"
                    >
                      <ArrowIcon />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
