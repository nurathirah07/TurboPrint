/*
 * How visitors move around the website (DESIGN.md, Revision 16): which way a page slides,
 * whether a page is still on its way, and whether the visitor is coming back to the catalogue.
 * Used by FlowLink (every internal link), the navbar, the catalogue and the header.
 */

// ---------- Direction of travel -------------------------------------------------------------------
// The pages in menu order; a product page sits "inside" the catalogue. Going to a page later in
// the order (or to the same place) slides forward (left); going to an earlier one slides back.

const ORDER: [prefix: string, order: number][] = [
  ["/products/", 1.5],
  ["/catalogue", 1],
  ["/guide", 2],
  ["/about", 3],
  ["/contact", 4],
];

/** Where a page sits in the menu order ("/" is 0) */
export function pageOrder(path: string): number {
  const clean = path.split(/[?#]/)[0] || "/";
  if (clean === "/") return 0;
  return ORDER.find(([prefix]) => clean.startsWith(prefix))?.[1] ?? 0;
}

export type FlowDirection = "nav-forward" | "nav-back";

/** The slide for going from one page to another */
export const directionBetween = (from: string, to: string): FlowDirection =>
  pageOrder(to) >= pageOrder(from) ? "nav-forward" : "nav-back";

// ---------- A page on its way ---------------------------------------------------------------------
// While a clicked link's page is still loading, <html data-navigating> is set (the header shows
// a thin moving bar, after a short delay so fast pages never flash it). Counted, like the scroll lock.

let navigating = 0;

export function markNavigating(on: boolean) {
  navigating = Math.max(0, navigating + (on ? 1 : -1));
  document.documentElement.toggleAttribute("data-navigating", navigating > 0);
}

// ---------- Coming back -----------------------------------------------------------------------------
// When the visitor goes back (the browser's Back, or a "back" link such as the product page's
// breadcrumb), the page they return to is noted, so the catalogue can put them back where they
// were: the same designs loaded and the same scroll position.

const RETURN_KEY = "turboprint:return";

/** Note that the visitor is going back to `path` */
export function noteReturn(path: string) {
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {}
}

/** A forward journey: nothing to restore */
export function clearReturn() {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {}
}

/** True (once) when the visitor has just come back to a page starting with `prefix` */
export function takeReturn(prefix: string): boolean {
  try {
    const path = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return !!path && path.startsWith(prefix);
  } catch {
    return false;
  }
}

// The design the visitor ended on (DESIGN.md, Revision 26): they may have stepped through several
// with previous / next, so on the way back the catalogue brings that design's card into view.
const LAST_DESIGN_KEY = "turboprint:last-design";

export function noteLastDesign(slug: string) {
  try {
    sessionStorage.setItem(LAST_DESIGN_KEY, slug);
  } catch {}
}

/** The last design viewed (once) */
export function takeLastDesign(): string | null {
  try {
    const slug = sessionStorage.getItem(LAST_DESIGN_KEY);
    sessionStorage.removeItem(LAST_DESIGN_KEY);
    return slug;
  } catch {
    return null;
  }
}

// The browser's Back and Forward buttons count as coming back. The note must be made before the
// router draws the page it returns to: vinext draws it inside its own popstate handler, which is
// registered first and so runs first (DESIGN.md, Revision 26). The Navigation API's "navigate"
// event comes before any popstate handler; browsers without it use popstate (enough for Next.js).
if (typeof window !== "undefined") {
  type TraverseEvent = Event & { navigationType?: string; destination?: { url: string } };
  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  navigation?.addEventListener("navigate", (e) => {
    const { navigationType, destination } = e as TraverseEvent;
    if (navigationType === "traverse" && destination) noteReturn(new URL(destination.url).pathname);
  });
  window.addEventListener("popstate", () => noteReturn(window.location.pathname));
}
