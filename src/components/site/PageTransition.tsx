import { ViewTransition } from "@/lib/view-transition";

/**
 * Wraps a page so it moves meaningfully (DESIGN.md, Revisions 3 and 16):
 * - links slide it with the direction of travel (FlowLink tags each one): "nav-forward" slides
 *   the page left, "nav-back" slides it right
 * - content arriving without a direction (after a loading skeleton, or the browser's Back and
 *   Forward buttons) rises gently into place ("page-reveal")
 * - switching language crossfades the page in place ("lang-swap", see LanguageSwitch)
 * Must wrap each page.tsx, not a layout: layouts persist, so they never enter or exit.
 */
const ENTER = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-reveal" };
const EXIT = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };
const UPDATE = { "lang-swap": "lang-swap", default: "none" };

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={ENTER} exit={EXIT} update={UPDATE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
