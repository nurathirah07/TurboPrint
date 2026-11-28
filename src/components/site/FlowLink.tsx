"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentProps } from "react";
import { clearReturn, directionBetween, markNavigating, noteReturn } from "@/lib/flow";

type FlowLinkProps = Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & {
  href: string;
  /**
   * Preload the whole page as soon as the visitor shows interest (mouse over, keyboard focus,
   * finger down) instead of with every link on screen. Product cards use it, so the page opens
   * at once and the photo can morph into it.
   */
  intent?: boolean;
  /**
   * The link returns the visitor to where they came from (the product page's breadcrumb back to
   * the catalogue), so that page puts them back in their place. A link that only slides "back"
   * in the menu order (Contact → Catalogue) is not a return and starts fresh.
   */
  returning?: boolean;
};

/**
 * Every internal link on the public website (DESIGN.md, Revision 16):
 * - slides the page the right way by itself (forward = left, back = right; lib/flow.ts),
 *   unless `transitionTypes` says otherwise
 * - while its page is still on its way, the header shows a thin moving bar (html[data-navigating])
 * - a `returning` link (the product page's breadcrumb) lets the catalogue put the visitor back
 *   where they were
 */
export function FlowLink({ href, intent = false, returning = false, transitionTypes, onClick, onPointerEnter, onFocus, onTouchStart, children, ...props }: FlowLinkProps) {
  const pathname = usePathname();
  const [warm, setWarm] = useState(false);
  const direction = directionBetween(pathname, href);
  const warmUp = () => intent && setWarm(true);

  return (
    <Link
      {...props}
      href={href}
      prefetch={intent ? warm : undefined}
      transitionTypes={transitionTypes ?? [direction]}
      onClick={(e) => {
        // Only an explicit return (or the browser's Back) brings the visitor back to their place
        if (returning) noteReturn(href);
        else clearReturn();
        onClick?.(e);
      }}
      onPointerEnter={(e) => {
        warmUp();
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        warmUp();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warmUp();
        onTouchStart?.(e);
      }}
    >
      {children}
      <PendingSignal />
    </Link>
  );
}

/** Tells the header while this link's page is still loading (Next's useLinkStatus) */
function PendingSignal() {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    markNavigating(true);
    return () => markNavigating(false);
  }, [pending]);
  return null;
}
