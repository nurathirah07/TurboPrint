"use client";

import { useRef, useState } from "react";

const LENS_W = 220;
const LENS_H = 150;

/**
 * Rectangle magnifier. While a mouse is over the photo, a rectangle follows the cursor
 * and shows that spot `zoom` times larger, using the full-size photo so print details stay sharp.
 * Touch screens don't get it (no hover), so taps still reach whatever is underneath.
 *
 * The lens draws the same photo with the same fit and padding, scaled around the cursor,
 * so what it shows always lines up with the photo below.
 */
export function ZoomLens({
  src,
  fit = "cover",
  imgClassName = "",
  zoom = 2.5,
  children,
}: {
  /** Full-size photo URL */
  src: string;
  /** Must match how the normal photo is fitted */
  fit?: "cover" | "contain";
  /** Padding classes used on the normal photo, so the lens lines up */
  imgClassName?: string;
  zoom?: number;
  children: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    setLens({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
  };

  // Keep the rectangle inside the photo
  const left = lens ? Math.min(Math.max(lens.x - LENS_W / 2, 0), lens.w - LENS_W) : 0;
  const top = lens ? Math.min(Math.max(lens.y - LENS_H / 2, 0), lens.h - LENS_H) : 0;

  return (
    <div
      ref={boxRef}
      onPointerMove={onMove}
      onPointerLeave={() => setLens(null)}
      className={`absolute inset-0 ${lens ? "cursor-crosshair" : ""}`}
    >
      {children}

      {lens && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 overflow-hidden rounded-xl bg-bg shadow-[0_18px_40px_-12px_rgb(11_13_20/0.45)] ring-2 ring-white"
          style={{ left, top, width: LENS_W, height: LENS_H }}
        >
          {/* The whole photo, scaled up and shifted so the cursor point sits under the lens */}
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: lens.w,
              height: lens.h,
              transform: `translate(${lens.x - left - lens.x * zoom}px, ${lens.y - top - lens.y * zoom}px) scale(${zoom})`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size original is needed for a sharp zoom */}
            <img
              src={src}
              alt=""
              draggable={false}
              className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"} ${imgClassName}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
