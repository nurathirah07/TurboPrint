"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";
import type { Media } from "@/lib/types";
import { imageUrl } from "@/lib/utils";

/**
 * Customer feedback photos in a row that scrolls sideways: swipe or scroll on touch,
 * arrows at the sides on larger screens. 1 card per view on phones, 2 on tablets, 4 on desktop.
 */
export function FeedbackCarousel({ items }: { items: Media[] }) {
  const { t } = useI18n();
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  // Move by one card
  const scrollByCard = (dir: number) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: "smooth" });
  };

  const arrow =
    "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-fg shadow-[0_8px_24px_-8px_rgb(11_13_20/0.35)] ring-1 ring-fg/10 transition-opacity duration-150 hover:bg-fg hover:text-white disabled:pointer-events-none disabled:opacity-0 sm:grid";

  return (
    <div className="relative">
      <button type="button" aria-label={t.feedback.previous} onClick={() => scrollByCard(-1)} disabled={atStart} className={`${arrow} -left-3 lg:-left-6`}>
        <ArrowIcon className="h-5 w-5 rotate-180" />
      </button>

      <ul
        ref={track}
        onScroll={update}
        aria-label={t.feedback.list}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((m) => (
          <li
            key={m.id}
            className="w-[82%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]"
          >
            <figure>
              {/* Screenshots are shown whole (contain) so no message text gets cropped */}
              <div className="relative aspect-4/5 overflow-hidden rounded-[1.25rem] bg-surface ring-1 ring-fg/8">
                <Image
                  src={imageUrl(m.image_path)}
                  alt={m.title ? t.feedback.from(m.title) : t.feedback.list}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 82vw"
                  className="object-contain p-2"
                />
              </div>
              {(m.title || m.caption) && (
                <figcaption className="mt-3 px-1">
                  {m.title && <span className="block font-semibold">{m.title}</span>}
                  {m.caption && <span className="block text-sm text-fg-muted">{m.caption}</span>}
                </figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>

      <button type="button" aria-label={t.feedback.next} onClick={() => scrollByCard(1)} disabled={atEnd} className={`${arrow} -right-3 lg:-right-6`}>
        <ArrowIcon className="h-5 w-5" />
      </button>
    </div>
  );
}
