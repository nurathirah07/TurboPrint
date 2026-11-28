import { ViewTransition } from "@/lib/view-transition";
import { getDictionary } from "@/lib/i18n/server";

/**
 * The frame for a page's loading skeleton (loading.tsx; DESIGN.md, Revision 16).
 * - It slides in with the direction of travel, like the page it stands in for.
 * - It waits 150ms before showing (.skeleton-wait), so a page that arrives quickly never
 *   flashes it.
 * - When the page arrives, it fades out quickly ("skeleton-out") while the page rises in.
 * The blocks inside mirror the real page's layout, so nothing jumps when it arrives.
 */
const ENTER = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };
const EXIT = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "skeleton-out" };

export async function RouteSkeleton({ children }: { children: React.ReactNode }) {
  const t = await getDictionary();
  return (
    <ViewTransition enter={ENTER} exit={EXIT} default="none">
      <div aria-busy="true" className="skeleton-wait">
        <span className="sr-only" role="status">{t.common.loading}</span>
        {children}
      </div>
    </ViewTransition>
  );
}

/** One placeholder block: the surface colour, gently pulsing (still with reduced motion) */
export function Bone({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}
