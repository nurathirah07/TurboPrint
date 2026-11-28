"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { ArrowIcon, WhatsAppIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";
import { NO_HANDS, wheelHands, wheelMotion, wheelPlay, type WheelHandEvent, type WheelHands, type WheelPlay } from "@/lib/machines";
import type { CustomerQuote } from "@/lib/types";

/** A card on the wheel: a customer's words, or one of the TurboPrint cards between them */
type Card =
  | { kind: "quote"; item: CustomerQuote; tone: (typeof TONES)[number] }
  | { kind: "words" } // the brand name in the stencil face, scrolling (the reference's type card)
  | { kind: "invite" }; // "Your team next?" with WhatsApp

const TONES = ["paper", "ink", "silver"] as const;
const MIN_RING = 10; // cards around the wheel: the deal is repeated until there are at least this many
const CRUISE = 0.15; // cards a second while nobody holds it: a new card faces up about every 7 seconds
const EASE_SPEED = 0.6; // seconds: how softly it picks up speed again once let go

/** The customers' cards in order, with the brand name after the first and the invitation after the third */
function deal(items: CustomerQuote[], invite: boolean): Card[] {
  const cards: Card[] = [];
  items.forEach((item, i) => {
    cards.push({ kind: "quote", item, tone: TONES[i % TONES.length] });
    if (i === 0) cards.push({ kind: "words" });
    if (invite && i === Math.min(2, items.length - 1)) cards.push({ kind: "invite" });
  });
  return cards;
}

const mod = (x: number, n: number) => ((x % n) + n) % n;
/** The shortest way round: x as a number of cards from -n/2 to n/2 */
const around = (x: number, n: number) => mod(x + n / 2, n) - n / 2;
const easeSettle = (k: number) => 1 - Math.pow(1 - k, 4); // fast start, soft landing
/** Caught while turning: from where it is, carrying its speed (in cards over the catch), to rest on a card */
const caught = (from: number, to: number, carry: number) => (k: number) =>
  (2 * k ** 3 - 3 * k ** 2 + 1) * from + (k ** 3 - 2 * k ** 2 + k) * carry + (3 * k ** 2 - 2 * k ** 3) * to;

/** A few words are set large, like a poster; the longest (240 characters) still fit the card */
function wordsSize(chars: number) {
  if (chars <= 40) return "text-[2rem] leading-[1.08] lg:text-[2.375rem]";
  if (chars <= 90) return "text-[1.4375rem] leading-[1.2] lg:text-[1.625rem]";
  if (chars <= 160) return "text-[1.0625rem] leading-[1.38] lg:text-[1.1875rem]";
  return "text-[0.875rem] leading-[1.45] lg:text-[0.9375rem]";
}

/** "TurboPrint" → TURBO / PRINT for the scrolling card; a name in capitals or with spaces splits at the spaces */
const brandWords = (name: string) => name.trim().split(/\s+|(?<=[a-z])(?=[A-Z])/).filter(Boolean);

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (change: () => void) => {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

type Motion = {
  p: number; // which card faces up, in cards (fractions while it moves)
  drawn: number; // the p the cards were last drawn at
  speed: number; // cards a second, eased toward CRUISE while nobody holds it
  anim: null | { to: number; start: number; duration: number; at: (k: number) => number };
  drag: null | { lastX: number; lastT: number; moved: number; v: number; id: number; captured: boolean };
  hands: WheelHands; // who is holding it (lib/machines.ts, wheelHands)
  play: WheelPlay;
  onScreen: boolean;
  suppressClick: boolean;
  slotPx: number; // pixels of drag that move the wheel by one card
  swipeTimer: number;
  settle: (target: number) => void;
  hand: (event: WheelHandEvent) => void;
};

/**
 * Customer feedback as a wheel of cards (DESIGN.md, Revisions 19–20), after the owner's reference
 * (ORBIT-5-01-LITE.gif). The cards stand on a large circle whose centre is below the section: the
 * one facing up is upright, the others tilt away and tuck behind a satin hub that carries the
 * arrows. It turns slowly and without stopping; a hand on it (the mouse over it, keyboard focus in
 * it, a tap or drag on a phone) catches it with the nearest card upright, and it turns on once let
 * go (lib/machines.ts, wheel). One animation-frame loop writes the turn straight to the page, and
 * only while the wheel is on screen. State on the page: [data-feedback][data-play][data-motion].
 */
export function FeedbackWheel({ items, waLink, brandName }: { items: CustomerQuote[]; waLink: string | null; brandName: string }) {
  const { t } = useI18n();
  const cards = deal(items, !!waLink);
  const words = brandWords(brandName);
  const longest = Math.max(4, ...words.map((w) => w.length));
  const total = cards.length;
  const size = total * Math.ceil(MIN_RING / total);
  const [play, setPlay] = useState<WheelPlay>("auto");
  const reduced = useSyncExternalStore(watchCalm, () => window.matchMedia(CALM).matches, () => false);
  const turning = play === "auto" && !reduced;
  const [current, setCurrent] = useState(0); // the slot facing up
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const motion = useRef<Motion>({
    p: 0, drawn: Number.NaN, speed: 0, anim: null, drag: null, hands: NO_HANDS, play: "auto", onScreen: false,
    suppressClick: false, slotPx: 320, swipeTimer: 0, settle: () => {}, hand: () => {},
  });

  // ---------- The motion loop ----------
  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const s = motion.current;
    const calm = window.matchMedia(CALM);
    slots.current.length = size;

    const measure = () => {
      s.slotPx = (slots.current[0]?.offsetWidth || 300) * 1.08;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(root);

    let frame = 0;
    let last = performance.now();
    let shownMotion = "";
    let shownSlot = 0;

    // Each card's place: how many cards it is from the one facing up (CSS turns that into an angle)
    const draw = () => {
      slots.current.forEach((el, slot) => {
        if (!el) return;
        const off = around(slot - s.p, size);
        el.style.setProperty("--off", off.toFixed(4));
        el.style.zIndex = String(100 - Math.round(Math.abs(off) * 10));
      });
      s.drawn = s.p;
    };

    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      const dragging = !!s.drag?.captured;
      if (s.anim && !dragging) {
        const a = s.anim;
        const k = Math.min(1, (now - a.start) / a.duration);
        s.p = a.at(k);
        if (k >= 1) {
          s.p = mod(a.to, size);
          s.anim = null;
        }
      } else if (!dragging) {
        // Nobody holding it: it picks up speed softly and turns on; held, it has already been caught
        const target = s.play === "auto" && !calm.matches && !document.hidden ? CRUISE : 0;
        s.speed += (target - s.speed) * (1 - Math.exp(-dt / EASE_SPEED));
        if (target === 0 && s.speed < 0.001) s.speed = 0;
        if (s.speed) s.p = mod(s.p + s.speed * dt, size);
      }
      if (s.p !== s.drawn) draw();

      // What the wheel is doing, for CSS, tests and agents (lib/machines.ts, wheelMotion)
      const mode = wheelMotion({ play: s.play, reducedMotion: calm.matches, dragging, settling: !!s.anim });
      if (mode !== shownMotion) root.dataset.motion = shownMotion = mode;
      const slot = mod(Math.round(s.p), size);
      if (slot !== shownSlot) {
        shownSlot = slot;
        setCurrent(slot);
      }
      frame = s.onScreen || s.anim || s.drag ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    s.settle = (target) => {
      window.clearTimeout(s.swipeTimer);
      s.speed = 0;
      if (calm.matches) {
        s.anim = null;
        s.p = mod(target, size);
      } else {
        const from = s.p;
        s.anim = { to: target, start: performance.now(), duration: Math.min(1100, 420 + 160 * Math.abs(target - from)), at: (k) => from + (target - from) * easeSettle(k) };
      }
      start();
    };
    // A hand on it: it eases to a stop with the nearest card upright, carrying on a touch before it stops
    const catchHere = () => {
      const carry = s.speed;
      s.speed = 0;
      if (s.anim || s.drag?.captured) return;
      const to = Math.round(s.p);
      if (calm.matches || Math.abs(to - s.p) < 0.001) {
        s.p = mod(to, size);
        return;
      }
      const duration = 650 + 500 * Math.abs(to - s.p);
      s.anim = { to, start: performance.now(), duration, at: caught(s.p, to, (carry * duration) / 1000) };
    };
    s.hand = (event) => {
      const hands = wheelHands(s.hands, event);
      if (hands === s.hands) return;
      s.hands = hands;
      const next = wheelPlay(hands);
      if (next === s.play) return;
      s.play = next;
      setPlay(next);
      if (next === "held") catchHere();
      start();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      s.onScreen = entry.isIntersecting;
      if (s.onScreen) start();
      else s.hand({ type: "away" }); // a phone's tap stops holding it once it's scrolled away
    }, { threshold: 0.25 });
    visibility.observe(stage);

    // On a phone, a tap anywhere else on the page lets it go
    const tapElsewhere = (e: Event) => {
      if (!root.contains(e.target as Node)) s.hand({ type: "let go", hand: "touch" });
    };
    document.addEventListener("pointerdown", tapElsewhere);

    // A sideways swipe on a trackpad turns it too, then it settles on the nearest card
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
      e.preventDefault();
      s.anim = null;
      s.speed = 0;
      s.p += e.deltaX / s.slotPx;
      window.clearTimeout(s.swipeTimer);
      s.swipeTimer = window.setTimeout(() => s.settle(Math.round(s.p)), 140);
      start();
    };
    stage.addEventListener("wheel", onWheel, { passive: false });

    start();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(s.swipeTimer);
      visibility.disconnect();
      resize.disconnect();
      document.removeEventListener("pointerdown", tapElsewhere);
      stage.removeEventListener("wheel", onWheel);
    };
  }, [size]);

  // ---------- The visitor's hands ----------
  const stepBy = (by: 1 | -1) => {
    const s = motion.current;
    s.settle(Math.round(s.anim ? s.anim.to : s.p) + by);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    motion.current.drag = { lastX: e.clientX, lastT: e.timeStamp, moved: 0, v: 0, id: e.pointerId, captured: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const s = motion.current;
    const d = s.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.lastX;
    d.moved += Math.abs(dx);
    // Only take over the pointer once it's clearly a drag, so a click still picks a card
    if (!d.captured && d.moved > 6) {
      stageRef.current?.setPointerCapture(e.pointerId);
      d.captured = true;
      s.anim = null;
      s.speed = 0;
      if (e.pointerType !== "mouse") s.hand({ type: "hold", hand: "touch" });
    }
    if (d.captured) {
      const by = -dx / s.slotPx;
      s.p += by;
      d.v = d.v * 0.5 + ((by / Math.max(1, e.timeStamp - d.lastT)) * 1000) * 0.5; // cards per second
    }
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
  };
  const endDrag = () => {
    const s = motion.current;
    const d = s.drag;
    s.drag = null;
    if (!d?.captured) return;
    // A flick carries on a little (up to three cards), then it settles on a card
    const base = Math.round(s.p);
    const flung = Math.round(s.p + Math.max(-8, Math.min(8, d.v)) * 0.2);
    s.settle(Math.max(base - 3, Math.min(base + 3, flung)));
    s.suppressClick = true;
  };
  // Clicking a card turns it to face up
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-slot]");
    if (!el) return;
    const s = motion.current;
    const here = mod(Math.round(s.p), size);
    const slot = Number(el.dataset.slot);
    if (slot === here) return;
    s.settle(Math.round(s.p) + around(slot - here, size));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    stepBy(e.key === "ArrowRight" ? 1 : -1);
  };

  return (
    <div
      ref={rootRef}
      data-feedback
      data-active={mod(current, total)}
      data-play={play}
      aria-roledescription="carousel"
      aria-label={t.feedback.list}
      onKeyDown={onKeyDown}
      // The mouse over it holds it; on a phone, a tap on it (a card or an arrow) does
      onPointerEnter={(e) => e.pointerType === "mouse" && motion.current.hand({ type: "hold", hand: "hover" })}
      onPointerLeave={(e) => e.pointerType === "mouse" && motion.current.hand({ type: "let go", hand: "hover" })}
      onPointerUp={(e) => e.pointerType !== "mouse" && motion.current.hand({ type: "hold", hand: "touch" })}
      // Keyboard focus inside holds it (a click on a button doesn't count: the mouse already does)
      onFocus={(e) => {
        if ((e.target as Element).matches(":focus-visible")) motion.current.hand({ type: "hold", hand: "focus" });
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) motion.current.hand({ type: "let go", hand: "focus" });
      }}
      className="wheel relative"
    >
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={onClick}
        onClickCapture={(e) => {
          if (!motion.current.suppressClick) return;
          e.preventDefault();
          e.stopPropagation();
          motion.current.suppressClick = false;
        }}
        className="wheel-stage"
      >
        {/* Only the card facing up is read out; while the visitor holds it, each new card is announced */}
        <div aria-live={turning ? "off" : "polite"} className="wheel-ring">
          {Array.from({ length: size }, (_, slot) => {
            const card = cards[slot % total];
            const facing = slot === current;
            const off = around(slot, size); // where it starts, before the first frame
            return (
              <div
                key={slot}
                ref={(el) => {
                  slots.current[slot] = el;
                }}
                data-slot={slot}
                data-card={card.kind}
                data-current={facing || undefined}
                role="group"
                aria-roledescription="slide"
                aria-label={t.feedback.slide((slot % total) + 1, total)}
                aria-hidden={!facing}
                className="wheel-card"
                style={{ "--off": off, zIndex: 100 - Math.abs(off) * 10 } as CSSProperties}
              >
                {card.kind === "quote" ? (
                  <figure className={`wheel-face wheel-${card.tone}`}>
                    <span aria-hidden="true" className="wheel-mark font-display">&ldquo;</span>
                    <blockquote
                      lang={card.item.lang}
                      className={`mt-4 min-h-0 flex-1 overflow-hidden font-semibold tracking-[-0.02em] text-pretty ${wordsSize(card.item.quote.length)}`}
                    >
                      <p>{card.item.quote}</p>
                    </blockquote>
                    <figcaption className="pt-5">
                      <span aria-hidden="true" className="wheel-rule block h-px w-8" />
                      <span className="mt-3 block leading-snug font-semibold">{card.item.name}</span>
                      {card.item.detail && <span className="wheel-detail mt-0.5 block text-sm leading-snug">{card.item.detail}</span>}
                    </figcaption>
                  </figure>
                ) : card.kind === "words" ? (
                  <div className="wheel-face wheel-chrome">
                    <span className="sr-only">{brandName}</span>
                    {/* Sized so the longest word fills the card's width */}
                    <div
                      aria-hidden="true"
                      className="wheel-words font-display"
                      style={{ "--letters": longest } as CSSProperties}
                    >
                      {[0, 1].map((copy) => (
                        <span key={copy} className="block">
                          {[0, 1, 2, 3].map((n) =>
                            words.map((word, w) => (
                              <span key={`${n}-${w}`} className={`block ${w % 2 ? "wheel-hollow" : ""}`}>
                                {word}
                              </span>
                            )),
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="wheel-face wheel-cobalt">
                    <span aria-hidden="true" className="wheel-stitch" />
                    {/* The stencil face is wide: never larger than lets its longest word fit */}
                    <p
                      className="wheel-invite font-display leading-[1.02] uppercase [hyphens:manual]"
                      style={{ "--letters": Math.max(...t.feedback.invite.split(/\s+/).map((w) => w.length)) } as CSSProperties}
                    >
                      {t.feedback.invite}
                    </p>
                    <p className="mt-4 leading-relaxed text-white/88">{t.feedback.inviteText}</p>
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={facing ? 0 : -1}
                        className="btn mt-auto w-full bg-white px-4 text-sm text-fg hover:bg-fg hover:text-white"
                      >
                        <WhatsAppIcon className="h-4.5 w-4.5" /> {t.home.chatOnWhatsApp}
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div aria-hidden="true" className="wheel-hub" />
      </div>

      {/* On the hub: back and on, a card at a time */}
      <div className="wheel-controls">
        <button type="button" onClick={() => stepBy(-1)} aria-label={t.feedback.previousCard} className="wheel-button">
          <ArrowIcon className="h-4.5 w-4.5 rotate-180" />
        </button>
        <button type="button" onClick={() => stepBy(1)} aria-label={t.feedback.nextCard} className="wheel-button">
          <ArrowIcon className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
}
