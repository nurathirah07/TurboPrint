import { FabricForm, FabricRow } from "@/components/admin/FabricForm";
import { GuideSetupAlert } from "@/components/admin/GuideTabs";
import { requireAdmin } from "@/lib/auth";
import type { GuideFabric } from "@/lib/guide";

export const metadata = { title: "Jersey Guide: fabrics" };

export default async function GuideFabricsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("fabrics").select("*").order("sort_order").order("created_at");
  if (error) return <GuideSetupAlert />;
  const fabrics = (data ?? []) as GuideFabric[];

  return (
    <div>
      <p className="text-sm text-muted">
        Each fabric shows in its group with its price: included, an upgrade, or price on WhatsApp. The price list
        lists them the same way. Lower order numbers show first.
      </p>
      <div className="mt-6 rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-4 font-semibold">Add a fabric</h2>
        <FabricForm />
      </div>
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {fabrics.map((f) => (
          <FabricRow key={f.id} fabric={f} />
        ))}
        {!fabrics.length && <li className="bg-panel p-8 text-center text-muted">No fabrics yet. The Fabrics section stays empty until you add one.</li>}
      </ul>
    </div>
  );
}
