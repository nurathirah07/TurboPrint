import { MediaManager } from "@/components/admin/MediaManager";
import { requireAdmin } from "@/lib/auth";
import type { Media } from "@/lib/types";

export const metadata = { title: "Photos" };

export default async function PhotosPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("media").select("*").order("sort_order").order("created_at");
  const items = (data as Media[] | null) ?? [];

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Photos</h1>
      <p className="mt-1 text-sm text-muted">
        Customer feedback appears on the home page; team photos appear on the About page.
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
          Photos aren&apos;t set up yet. Run <code>supabase/migrations/2026-11-22-feedback-team-faqs.sql</code> in the
          Supabase SQL Editor once, then refresh this page.
        </p>
      )}

      <section className="mt-10">
        <h2 className="font-semibold">Customer feedback</h2>
        <p className="mb-4 text-sm text-muted">Screenshots of reviews or messages, or photos customers sent you.</p>
        <MediaManager
          kind="feedback"
          items={items.filter((m) => m.kind === "feedback")}
          titleLabel="Customer or team name"
          titlePlaceholder="e.g. FC Kelana"
        />
      </section>

      <section className="mt-12">
        <h2 className="font-semibold">Team &amp; on-site</h2>
        <p className="mb-4 text-sm text-muted">Photos of your team, your workshop, or you at events.</p>
        <MediaManager
          kind="team"
          items={items.filter((m) => m.kind === "team")}
          titleLabel="Who or where"
          titlePlaceholder="e.g. Printing at our workshop"
        />
      </section>
    </div>
  );
}
