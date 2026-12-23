import { CollarForm, CollarRow } from "@/components/admin/CollarForm";
import { GuideSetupAlert } from "@/components/admin/GuideTabs";
import { requireAdmin } from "@/lib/auth";
import type { GuideCollar } from "@/lib/guide";

export const metadata = { title: "Jersey Guide: collar types" };

export default async function GuideCollarsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("collars").select("*").order("sort_order").order("created_at");
  if (error) return <GuideSetupAlert />;
  const collars = (data ?? []) as GuideCollar[];

  return (
    <div>
      <p className="text-sm text-muted">
        Collars show in their group with their code, which customers send on WhatsApp. Lower order numbers show first.
      </p>
      <div className="mt-6 rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-4 font-semibold">Add a collar type</h2>
        <CollarForm />
      </div>
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {collars.map((c) => (
          <CollarRow key={c.id} collar={c} />
        ))}
        {!collars.length && <li className="bg-panel p-8 text-center text-muted">No collar types yet. The section stays empty until you add one.</li>}
      </ul>
    </div>
  );
}
