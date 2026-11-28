import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order").order("name");

  return (
    <div>
      <Link href="/admin/products" className="text-sm text-muted hover:text-text">← Products</Link>
      <h1 className="mt-2 mb-8 font-display text-2xl font-black tracking-wide uppercase">Add product</h1>
      <ProductForm categories={categories ?? []} />
    </div>
  );
}
