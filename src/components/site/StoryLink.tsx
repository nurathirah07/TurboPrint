"use client";

import { FlowLink } from "@/components/site/FlowLink";
import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/client";

/**
 * "Read our story": the home page's About band button (DESIGN.md, Revision 8).
 * - Hover or keyboard focus: white ink sweeps in from the left, and the label turns dark exactly
 *   where the ink has passed (a second, dark copy of the label clipped with it). `.story-link`
 *   in globals.css.
 * - Mouse nearby: it drifts a few pixels toward the cursor, eased (mouse devices only, never with
 *   reduced motion). Written straight to the element's style each frame: no React re-renders.
 * - Press: the usual `.btn` press; then the About page, sliding forward.
 */
export function StoryLink() {
  const link = useRef<HTMLAnchorElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    const el = link.current;
    if (!el) return;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!mouse || calm) return;

    let target = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let frame = 0;
    let visible = false;
    const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

    const tick = () => {
      pos = { x: pos.x + (target.x - pos.x) * 0.15, y: pos.y + (target.y - pos.y) * 0.15 };
      el.style.translate = `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px`;
      const settling = Math.abs(target.x - pos.x) > 0.05 || Math.abs(target.y - pos.y) > 0.05;
      frame = settling ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      // Within about 4rem of its edges, it leans toward the cursor: at most 8px across, 6px up/down
      const near = Math.abs(dx) < r.width / 2 + 64 && Math.abs(dy) < r.height / 2 + 64;
      target = near ? { x: clamp(dx * 0.2, 8), y: clamp(dy * 0.3, 6) } : { x: 0, y: 0 };
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // Only while the button is on screen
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
    <FlowLink ref={link} href="/about" className="story-link btn border-white/40 text-white">
      {t.home.readOurStory}
      {/* The ink: the same label, dark on white, revealed left to right (hidden from screen readers) */}
      <span aria-hidden="true" className="story-ink">
        {t.home.readOurStory}
      </span>
    </FlowLink>
  );
}
