import { FaqForm } from "@/components/admin/FaqForm";
import { FaqRow } from "@/components/admin/FaqRow";
import { requireAdmin } from "@/lib/auth";
import type { Faq } from "@/lib/types";

export const metadata = { title: "FAQs" };

export default async function FaqsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("faqs").select("*").order("sort_order").order("created_at");
  const faqs = (data as Faq[] | null) ?? [];

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">FAQs</h1>
      <p className="mt-1 text-sm text-muted">Questions and answers shown on the home page. Lower order numbers show first.</p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
          FAQs aren&apos;t set up yet. Run <code>supabase/migrations/2026-11-22-feedback-team-faqs.sql</code> in the
          Supabase SQL Editor once, then refresh this page.
        </p>
      )}

      <div className="mt-8 rounded-xl border border-line bg-panel p-5">
        <FaqForm />
      </div>

      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {faqs.map((f) => (
          <FaqRow key={f.id} faq={f} />
        ))}
        {!faqs.length && <li className="bg-panel p-8 text-center text-muted">No FAQs yet. The FAQ section stays hidden until you add one.</li>}
      </ul>
    </div>
  );
}
