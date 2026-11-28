"use client";

import Image from "next/image";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { productPhotoName } from "@/lib/transitions";
import { ViewTransition } from "@/lib/view-transition";
import { ZoomLens } from "@/components/site/ZoomLens";
import { useI18n } from "@/lib/i18n/client";
import { viewer } from "@/lib/machines";
import { useEscape, useFocusReturn, useScrollLock } from "@/lib/overlay";
import { imageUrl } from "@/lib/utils";

/**
 * Product photos with thumbnails and a full-screen view (arrow keys / swipe to browse).
 * The main photo shares its name with the product card, so the card photo morphs into it.
 * State: inline · fullscreen, plus the photo shown (lib/machines.ts, viewer), on the page as
 * [data-gallery][data-state]. Full screen moves focus to its close button and gives it back to
 * the photo when it closes.
 */
export function Gallery({ images, name, slug }: { images: string[]; name: string; slug: string }) {
  const { t } = useI18n();
  const [{ view, index }, send] = useReducer(viewer, { view: "inline", index: 0 });
  const fullscreen = view === "fullscreen";
  // Where a swipe started: a ref, so touching the photo never re-renders the gallery
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const count = images.length;
  const go = useCallback((by: 1 | -1) => send({ type: "step", by, count }), [count]);
  const shrink = useCallback(() => send({ type: "shrink" }), []);

  // Full screen: arrows browse, Escape closes, the page stays still, focus goes in and comes back
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fullscreen, go]);
  useEscape(fullscreen, shrink);
  useScrollLock(fullscreen);
  useFocusReturn(fullscreen);
  useEffect(() => {
    if (fullscreen) closeRef.current?.focus({ preventScroll: true });
  }, [fullscreen]);

  if (count === 0) {
    return (
      <ViewTransition name={productPhotoName(slug)} share="morph" default="none">
        <div className="ink-field grain flex aspect-square flex-col justify-end rounded-[1.25rem] p-6">
          <span className="text-h1">{name}</span>
          <span className="mt-3 text-fg-muted">{t.product.photoSoon}</span>
        </div>
      </ViewTransition>
    );
  }

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      touchX.current = e.touches[0].clientX;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const start = touchX.current;
      touchX.current = null;
      if (start === null || count < 2) return;
      const dx = e.changedTouches[0].clientX - start;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    },
  };

  return (
    <div data-gallery data-state={view}>
      <ViewTransition name={productPhotoName(slug)} share="morph" default="none">
      {/* Square and uncropped, like the catalogue card it morphs from */}
      <button
        type="button"
        onClick={() => send({ type: "enlarge" })}
        className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-[1.25rem] bg-surface"
        aria-label={t.product.photoFullScreen}
        {...swipe}
      >
        {/* Hover with a mouse to magnify part of the design */}
        <ZoomLens src={imageUrl(images[index])} fit="contain">
          <Image
            src={imageUrl(images[index])}
            alt={t.product.photoOf(name, index + 1)}
            fill
            preload
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain"
          />
        </ZoomLens>
        {count > 1 && (
          <span className="absolute right-3 bottom-3 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold tabular-nums backdrop-blur">
            {index + 1} / {count}
          </span>
        )}
      </button>
      </ViewTransition>

      {count > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => send({ type: "show", index: i })}
              aria-label={t.product.showPhoto(i + 1)}
              aria-pressed={i === index}
              className={`relative aspect-square overflow-hidden rounded-xl ring-2 transition-[opacity,box-shadow] duration-150 ${
                i === index ? "ring-fg" : "opacity-60 ring-transparent hover:opacity-100"
              }`}
            >
              <Image src={imageUrl(img)} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {fullscreen && (
        <div
          className="enter-rise fixed inset-0 z-60 flex items-center justify-center bg-bg/95 backdrop-blur"
          onClick={shrink}
          role="dialog"
          aria-modal="true"
          data-state="open"
          aria-label={t.product.photosOf(name)}
          {...swipe}
        >
          <div className="relative h-[85vh] w-[92vw]" onClick={(e) => e.stopPropagation()}>
            <Image src={imageUrl(images[index])} alt={name} fill sizes="92vw" className="object-contain" />
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={shrink}
            className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white text-xl shadow-sm ring-1 ring-fg/10 transition-colors duration-150 hover:bg-fg hover:text-white"
            aria-label={t.product.close}
          >
            ×
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); go(-1); }}
                className="absolute left-3 grid h-12 w-12 place-items-center rounded-full bg-white text-2xl shadow-sm ring-1 ring-fg/10 transition-colors duration-150 hover:bg-fg hover:text-white"
                aria-label={t.product.previousPhoto}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); go(1); }}
                className="absolute right-3 grid h-12 w-12 place-items-center rounded-full bg-white text-2xl shadow-sm ring-1 ring-fg/10 transition-colors duration-150 hover:bg-fg hover:text-white"
                aria-label={t.product.nextPhoto}
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
