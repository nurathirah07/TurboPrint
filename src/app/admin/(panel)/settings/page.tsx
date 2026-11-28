import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Settings</h1>
      <p className="mt-1 mb-8 text-sm text-muted">Brand details, WhatsApp and Facebook shown across the website.</p>
      <SettingsForm settings={data ?? {}} />
    </div>
  );
}
