"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/client";
// The owner's designs, worn ("Untitled design (1)/(2)/(3).png", 4:5, soft faded necks)
import batik from "../../../public/assets/images/hero-fig-batik.webp";
import jersey from "../../../public/assets/images/hero-fig-jersey.webp";
import polo from "../../../public/assets/images/hero-fig-polo.webp";
// Blue light streaks: the owner's wallpaper ("4K & HD Wallpapers - WallpaperCat.jpg", 736x414),
// upscaled 4x with Real-ESRGAN so it stays sharp across the hero
import streaks from "../../../public/assets/images/hero-streaks-hd.jpg";

/**
 * Where each design stands, as in the owner's reference ("Group 1.jpg"), found by matching the
 * images to it. Percentages of the stage, which has the reference's shape (2311 x 1341, see
 * `.hero-stage` in globals.css). Batik cut by the left edge, jersey centred behind the copy, polo
 * cut by the right edge.
 */
const FIGURES: { src: StaticImageData; alt: "batik" | "jersey" | "polo"; left: string; top: string; width: string }[] = [
  { src: batik, alt: "batik", left: "-7.16%", top: "20.4%", width: "35.81%" },
  { src: jersey, alt: "jersey", left: "31.51%", top: "34.08%", width: "37.11%" },
  { src: polo, alt: "polo", left: "72.66%", top: "23.09%", width: "35.55%" },
];

/**
 * The home hero's artwork: the light streaks across the whole hero, and the three designs at 60%
 * opacity, so the streaks show through them. On wide screens the designs shift gently with the
 * mouse (eased, never with reduced motion), and the streaks stay still: that difference is the depth.
 * The shift writes straight to the element's style each frame: no React re-renders.
 */
export function HeroArt() {
  const stage = useRef<HTMLDivElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!mouse || calm) return;

    // Wide screens only: below 1024px the designs sit in the page flow under the copy
    const wide = window.matchMedia("(min-width: 64rem)");
    let target = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let frame = 0;
    let visible = true;

    const tick = () => {
      pos = { x: pos.x + (target.x - pos.x) * 0.08, y: pos.y + (target.y - pos.y) * 0.08 };
      el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      const settling = Math.abs(target.x - pos.x) > 0.1 || Math.abs(target.y - pos.y) > 0.1;
      frame = settling ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      // Up to about 9px sideways and 6px up/down, moving against the cursor
      target = wide.matches
        ? { x: (0.5 - e.clientX / window.innerWidth) * 17.6, y: (0.5 - e.clientY / window.innerHeight) * 11.2 }
        : { x: 0, y: 0 };
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // Only follow the mouse while the hero is on screen
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      {/* The light streaks: the whole hero, behind everything, at 60% like the designs (the
          reference's streaks measure at 62% of the wallpaper's brightness) */}
      <div aria-hidden="true" className="hero-streaks pointer-events-none absolute inset-0 opacity-60">
        <Image
          src={streaks}
          alt=""
          fill
          // The page's largest picture on phones: fetched first (the docs prefer this to `preload`)
          loading="eager"
          fetchPriority="high"
          quality={90}
          // Covers the hero: a little wider than the screen on desktop, far wider on tall phones
          sizes="(min-width: 1024px) 110vw, 400vw"
          className="object-cover"
        />
      </div>

      {/* The three designs, each at 60% opacity */}
      <div ref={stage} className="hero-stage pointer-events-none">
        {FIGURES.map((f) => (
          <div key={f.alt} className="absolute aspect-[4/5] opacity-60" style={{ left: f.left, top: f.top, width: f.width }}>
            <Image src={f.src} alt={t.home.heroAlt[f.alt]} fill loading="eager" quality={75} sizes="(min-width: 1024px) 46vw, 56vw" className="object-contain" />
          </div>
        ))}
      </div>
    </>
  );
}
