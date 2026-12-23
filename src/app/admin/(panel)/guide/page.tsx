import { GuideSetupAlert } from "@/components/admin/GuideTabs";
import { PriceListForm } from "@/components/admin/PriceListForm";
import { requireAdmin } from "@/lib/auth";
import type { PriceAddon, PriceTier } from "@/lib/guide";

export const metadata = { title: "Jersey Guide: prices" };

export default async function GuidePricesPage() {
  const { supabase } = await requireAdmin();
  const [settingsRes, tiersRes, addonsRes] = await Promise.all([
    supabase.from("settings").select("price_list_on, price_note, price_note_ms").eq("id", 1).maybeSingle(),
    supabase.from("price_tiers").select("id, min_qty, price").order("min_qty"),
    supabase.from("price_addons").select("*").order("sort_order").order("created_at"),
  ]);
  if (settingsRes.error || tiersRes.error || addonsRes.error) return <GuideSetupAlert />;

  const s = settingsRes.data as { price_list_on: boolean; price_note: string | null; price_note_ms: string | null } | null;
  return (
    <PriceListForm
      tiers={(tiersRes.data ?? []) as PriceTier[]}
      addons={(addonsRes.data ?? []) as PriceAddon[]}
      listOn={s?.price_list_on ?? true}
      note={s?.price_note ?? null}
      noteMs={s?.price_note_ms ?? null}
    />
  );
}
