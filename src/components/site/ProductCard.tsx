"use client";

import Image from "next/image";
import { ViewTransition } from "@/lib/view-transition";
import { FlowLink } from "@/components/site/FlowLink";
import { productPhotoName } from "@/lib/transitions";
import { useI18n } from "@/lib/i18n/client";
import type { ProductSummary } from "@/lib/types";
import { imageUrl } from "@/lib/utils";

const SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

/**
 * One design. `eager`: it's in the first row the visitor sees, so its photo loads straight away rather
 * than lazily (`first`: and before anything else, the page's largest picture). `heading`: 2 in the
 * catalogue (under the page's h1), 3 under a section heading ("You may also like").
 */
export function ProductCard({ product, eager = false, first = false, heading = 3, from }: { product: ProductSummary; eager?: boolean; first?: boolean; heading?: 2 | 3; from?: string }) {
  const Heading = heading === 2 ? "h2" : "h3";
  const { t } = useI18n();
  const [cover, second] = product.images ?? [];

  // `from`: the catalogue view this card is in, so the design page's previous / next follow it
  return (
    <FlowLink href={`/products/${product.slug}${from ? `?${from}` : ""}`} intent className="group block">
      <ViewTransition name={productPhotoName(product.slug)} share="morph" default="none">
        {/* Square, and the whole photo shows: the catalogue posters are square, with the design
            code printed along their left edge, so nothing may be cropped */}
        <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-surface">
          {cover ? (
            <>
              <Image
                src={imageUrl(cover)}
                alt={product.name}
                fill
                sizes={SIZES}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={first ? "high" : undefined}
                className={`object-contain transition-transform duration-300 ease-enter ${second ? "" : "group-hover:scale-[1.04]"}`}
              />
              {/* Hover shows the second photo, if there is one */}
              {second && (
                <Image
                  src={imageUrl(second)}
                  alt=""
                  fill
                  sizes={SIZES}
                  className="object-contain opacity-0 transition-opacity duration-300 ease-enter group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            // No photo yet: a quiet tile with the product name, not a stand-in picture
            <div className="flex h-full flex-col justify-end border border-fg/10 p-4 transition-colors duration-200 group-hover:bg-surface-2">
              <span className="text-h2 text-fg-subtle">{product.name}</span>
              <span className="mt-2 text-sm text-fg-subtle">{t.card.photoSoon}</span>
            </div>
          )}
          {product.badge && (
            <span className="absolute top-3 left-3 rounded-full bg-fg px-2.5 py-1 text-xs font-semibold text-white">
              {product.badge}
            </span>
          )}
          {/* "View" cue slides up on hover (mouse only), so the card reads as clickable */}
          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 translate-y-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-fg opacity-0 shadow-sm transition-[opacity,translate] duration-200 ease-enter group-hover:translate-y-0 group-hover:opacity-100"
          >
            {t.card.viewDesign}
          </span>
        </div>
      </ViewTransition>

      {product.category?.name && <p className="mt-4 text-sm text-fg-subtle">{product.category.name}</p>}
      <Heading className="mt-1 text-lg leading-snug font-semibold text-fg underline-offset-4 group-hover:underline">
        {product.name}
      </Heading>
    </FlowLink>
  );
}

/** The designs in a grid; each card rises in as it comes up the screen, a row left to right (.stagger-grid) */
export function ProductGrid({ products, eagerFirst = 0, heading = 3, from }: { products: ProductSummary[]; eagerFirst?: number; heading?: 2 | 3; from?: string }) {
  return (
    <div className="stagger-grid grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} eager={i < eagerFirst} first={eagerFirst > 0 && i === 0} heading={heading} from={from} />
      ))}
    </div>
  );
}
