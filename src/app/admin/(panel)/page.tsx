import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();

  const products = () => supabase.from("products").select("id", { count: "exact", head: true });

  const [totalRes, activeRes, featuredRes, categoriesRes, settingsRes] = await Promise.all([
    products(),
    products().eq("is_active", true),
    products().eq("is_featured", true),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("settings").select("whatsapp_number").eq("id", 1).maybeSingle(),
  ]);

  const total = totalRes.count ?? 0;
  const active = activeRes.count ?? 0;
  const featured = featuredRes.count ?? 0;
  const categories = categoriesRes.count ?? 0;
  const settings = settingsRes.data;

  const stats = [
    { label: "Products", value: total },
    { label: "Showing on website", value: active },
    { label: "Best sellers on home", value: featured },
    { label: "Categories", value: categories },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">Add a product here and it appears on the website straight away.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-panel p-5">
            <p className="font-display text-3xl font-black text-cyan">{s.value}</p>
            <p className="mt-1 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      {!settings?.whatsapp_number && (
        <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
          The WhatsApp number isn&apos;t set yet, so order buttons are hidden.{" "}
          <Link href="/admin/settings" className="font-semibold underline">Add it in Settings</Link>.
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/products/new" className="cut bg-blue px-5 py-3 font-semibold text-white hover:bg-cyan hover:text-ink">
          + Add product
        </Link>
        <Link href="/admin/categories" className="cut border border-line px-5 py-3 font-semibold hover:border-cyan">
          Manage categories
        </Link>
      </div>
    </div>
  );
}
