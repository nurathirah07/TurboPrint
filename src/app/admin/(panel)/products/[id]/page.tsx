import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import type { Product } from "@/lib/types";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("*").order("sort_order").order("name"),
  ]);
  if (!product) notFound();

  return (
    <div>
      <Link href="/admin/products" className="text-sm text-muted hover:text-text">← Products</Link>
      <div className="mt-2 mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black tracking-wide uppercase">Edit product</h1>
        {product.is_active && (
          <Link href={`/products/${product.slug}`} target="_blank" className="text-sm font-medium text-cyan hover:underline">
            View on website ↗
          </Link>
        )}
      </div>
      <ProductForm product={product as Product} categories={categories ?? []} />
    </div>
  );
}
