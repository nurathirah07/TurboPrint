"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { FlowLink } from "@/components/site/FlowLink";
import { useI18n } from "@/lib/i18n/client";
import { designIntro, orderMessage } from "@/lib/utils";

const MAX_QTY = 999;

/**
 * Order panel on the product page. The visitor picks the sizes they need and how many pieces;
 * the WhatsApp button rewrites itself to match ("Order 20 pcs on WhatsApp") and puts those
 * details into the pre-typed message. On phones, a slim order bar slides up from the bottom
 * once the main button has scrolled out of view.
 */
export function OrderPanel({
  productName,
  sizes,
  phone,
  brandName,
}: {
  productName: string;
  sizes: string[];
  phone: string | null;
  brandName: string;
}) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [showBar, setShowBar] = useState(false);
  const ctaRef = useRef<HTMLAnchorElement>(null);

  // Show the phone order bar only while the main button is off screen (and we've scrolled past it)
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!phone) return null;

  // Keep the chosen sizes in the order they're listed on the product
  const toggle = (size: string) =>
    setPicked((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : sizes.filter((s) => s === size || prev.includes(s))));
  const clamp = (n: number) => Math.max(1, Math.min(MAX_QTY, Math.round(n) || 1));
  // Functional updates, so fast repeated taps each count
  const setQuantity = (n: number) => setQty(clamp(n));
  const bump = (step: number) => setQty((q) => clamp(q + step));

  const message = orderMessage(designIntro(brandName, productName), {
    quantity: qty,
    sizes: picked.length ? picked.join(", ") : undefined,
  });
  const href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const label = qty > 1 ? t.product.orderPieces(qty) : t.product.order;

  // Link to the Jersey Guide, at the right of the first label: the Sizes line, or Quantity when
  // a design has no sizes listed. Placed beside the label, as a legend can't hold a link.
  const sizeChart = (
    <FlowLink
      href="/guide#sizes"
      className="absolute top-0 right-0 text-sm font-medium text-fg-muted underline-offset-4 transition-colors duration-150 hover:text-primary-text hover:underline"
    >
      {t.product.sizeChart}
    </FlowLink>
  );

  return (
    <div className="mt-10 space-y-8">
      {sizes.length > 0 && (
        <fieldset className="relative">
          <legend className="font-semibold">
            {t.product.sizes} <span className="font-normal text-fg-muted">{t.product.pickSizes}</span>
          </legend>
          {sizeChart}
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((size) => {
              const on = picked.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(size)}
                  className={`min-h-11 min-w-12 rounded-full px-4 text-sm font-semibold tabular-nums transition-[background-color,color,box-shadow,scale] duration-150 active:scale-95 ${
                    on ? "bg-fg text-white" : "bg-white text-fg ring-1 ring-fg/15 hover:ring-fg/45"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="relative">
        <label htmlFor="order-qty" className="block font-semibold">{t.product.quantity}</label>
        {sizes.length === 0 && sizeChart}
        <div className="mt-3 inline-flex items-center rounded-full bg-white ring-1 ring-fg/15">
          <button
            type="button"
            onClick={() => bump(-1)}
            disabled={qty <= 1}
            aria-label={t.product.oneLess}
            className="grid h-11 w-11 place-items-center rounded-full text-xl transition-colors duration-150 hover:bg-surface disabled:opacity-35"
          >
            −
          </button>
          <input
            id="order-qty"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_QTY}
            value={qty}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="h-11 w-16 bg-transparent text-center text-base font-semibold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => bump(1)}
            disabled={qty >= MAX_QTY}
            aria-label={t.product.oneMore}
            className="grid h-11 w-11 place-items-center rounded-full text-xl transition-colors duration-150 hover:bg-surface disabled:opacity-35"
          >
            +
          </button>
        </div>
      </div>

      <div>
        <a
          ref={ctaRef}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whatsapp w-full min-h-14 text-base tabular-nums sm:w-auto"
        >
          <WhatsAppIcon className="h-5 w-5" /> {label}
        </a>
        <p className="mt-3 text-sm text-fg-muted">
          {picked.length ? `${t.product.sizesAdded(picked.join(", "))} ` : ""}
          {t.product.addDetails}
        </p>
      </div>

      {/* Phone order bar */}
      <div
        aria-hidden={!showBar}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-fg/10 bg-bg/90 px-4 py-3 backdrop-blur-xl transition-[translate,opacity] lg:hidden ${
          showBar ? "translate-y-0 opacity-100 duration-200 ease-enter" : "pointer-events-none translate-y-full opacity-0 duration-150 ease-exit"
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{productName}</span>
          <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={showBar ? 0 : -1} className="btn btn-whatsapp min-h-11 shrink-0 px-4 text-sm tabular-nums">
            <WhatsAppIcon className="h-4 w-4" /> {label}
          </a>
        </div>
      </div>
    </div>
  );
}
