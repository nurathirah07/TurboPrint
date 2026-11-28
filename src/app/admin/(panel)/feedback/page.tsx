import { TestimonialForm } from "@/components/admin/TestimonialForm";
import { TestimonialRow } from "@/components/admin/TestimonialRow";
import { requireAdmin } from "@/lib/auth";
import type { Testimonial } from "@/lib/types";

export const metadata = { title: "Feedback" };

export default async function FeedbackPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("testimonials").select("*").order("sort_order").order("created_at");
  const items = (data as Testimonial[] | null) ?? [];

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Feedback</h1>
      <p className="mt-1 text-sm text-muted">
        What customers said about their order, shown as cards that turn on the home page, before the FAQs. Lower order numbers show first.
      </p>
      <p className="mt-3 max-w-[70ch] rounded-lg border border-line bg-panel p-4 text-sm">
        Only add real feedback, in the customer&apos;s own words, and ask them first if it can be shown with their name.
        Screenshots of messages go in Photos instead; they show under these on the home page.
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
          Feedback isn&apos;t set up yet. Run <code>supabase/migrations/2026-11-26-testimonials.sql</code> in the
          Supabase SQL Editor once, then refresh this page.
        </p>
      )}

      <div className="mt-8 rounded-xl border border-line bg-panel p-5">
        <TestimonialForm />
      </div>

      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {items.map((item) => (
          <TestimonialRow key={item.id} item={item} />
        ))}
        {!items.length && (
          <li className="bg-panel p-8 text-center text-muted">No feedback yet. The section stays hidden until you add the first one.</li>
        )}
      </ul>
    </div>
  );
}
