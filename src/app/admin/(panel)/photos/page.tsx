import { MediaManager } from "@/components/admin/MediaManager";
import { requireAdmin } from "@/lib/auth";
import type { Media } from "@/lib/types";

export const metadata = { title: "Team photos" };

export default async function PhotosPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("media").select("*").eq("kind", "team").order("sort_order").order("created_at");
  const items = (data as Media[] | null) ?? [];

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Team photos</h1>
      <p className="mt-1 text-sm text-muted">
        Photos of your team, your workshop, or you at events. They appear on the About page. Customer feedback is under
        Feedback.
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
          Photos aren&apos;t set up yet. Run <code>supabase/migrations/2026-11-22-feedback-team-faqs.sql</code> in the
          Supabase SQL Editor once, then refresh this page.
        </p>
      )}

      <section className="mt-8">
        <MediaManager
          kind="team"
          items={items}
          titleLabel="Who or where"
          titlePlaceholder="e.g. Printing at our workshop"
        />
      </section>
    </div>
  );
}
