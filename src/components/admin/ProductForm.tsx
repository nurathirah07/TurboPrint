"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { saveProduct } from "@/app/admin/actions";
import { asTree, categoryPath } from "@/lib/categories";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_BUCKET } from "@/lib/supabase/env";
import type { Category, Product } from "@/lib/types";
import { compress } from "@/lib/upload";
import { imageUrl } from "@/lib/utils";


export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, formAction, saving] = useActionState(saveProduct, undefined);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const newlyUploaded = useRef<Set<string>>(new Set());
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(null);
    const supabase = createClient();
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    setUploading((n) => n + list.length);

    await Promise.all(
      list.map(async (file) => {
        const blob = await compress(file);
        const ext = blob.type === "image/webp" ? "webp" : file.name.split(".").pop() || "jpg";
        const path = `products/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000" });
        if (error) {
          setUploadError(`Upload failed: ${error.message}`);
        } else {
          newlyUploaded.current.add(path);
          setImages((prev) => [...prev, path]);
        }
        setUploading((n) => n - 1);
      }),
    );
    if (fileInput.current) fileInput.current.value = "";
  }

  function removeImage(path: string) {
    setImages((prev) => prev.filter((p) => p !== path));
    // Photos uploaded in this session but not saved yet can be deleted right away.
    // Photos that were already saved are deleted by the server when you press Save.
    if (newlyUploaded.current.has(path)) {
      createClient().storage.from(IMAGE_BUCKET).remove([path]);
      newlyUploaded.current.delete(path);
    }
  }

  function move(index: number, step: number) {
    setImages((prev) => {
      const next = [...prev];
      const target = index + step;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <form action={formAction} className="space-y-8">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      {/* ----- Photos ----- */}
      <section className="rounded-xl border border-line bg-panel p-5 sm:p-6">
        <h2 className="font-semibold">Photos</h2>
        <p className="mt-1 text-sm text-muted">The first photo is the cover shown in the catalogue.</p>

        <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((path, i) => (
            <div key={path} className="group relative aspect-[4/5] overflow-hidden rounded-lg border border-line bg-panel-2">
              <Image src={imageUrl(path)} alt="" fill sizes="160px" className="object-cover" />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-cyan px-1.5 py-0.5 text-[10px] font-bold text-ink">COVER</span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-ink/80 p-1.5 text-xs">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left" className="rounded px-2 py-1 hover:bg-panel-2 disabled:opacity-30">←</button>
                <button type="button" onClick={() => removeImage(path)} aria-label="Remove photo" className="rounded px-2 py-1 text-red-400 hover:bg-panel-2">Remove</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move right" className="rounded px-2 py-1 hover:bg-panel-2 disabled:opacity-30">→</button>
              </div>
            </div>
          ))}

          <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-center text-sm text-muted transition hover:border-cyan hover:text-cyan">
            <span className="text-2xl">+</span>
            {uploading > 0 ? `Uploading ${uploading}…` : "Add photos"}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
        </div>
        {uploadError && <p role="alert" className="mt-3 text-sm text-red-400">{uploadError}</p>}
      </section>

      {/* ----- Details ----- */}
      <section className="grid gap-5 rounded-xl border border-line bg-panel p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="label">Product name *</label>
          <input id="name" name="name" required defaultValue={product?.name} className="input" placeholder="e.g. Velocity Racing Jersey" />
        </div>

        <div>
          <label htmlFor="category_id" className="label">Category</label>
          <select id="category_id" name="category_id" defaultValue={product?.category_id ?? categories[0]?.id ?? ""} className="input">
            <option value="">No category</option>
            {/* Each main category, then its sub-categories as "Jerseys › Sport Series" */}
            {asTree(categories).map((c) => (
              <option key={c.id} value={c.id}>{categoryPath(categories, c.id)}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sizes" className="label">Sizes</label>
          <input id="sizes" name="sizes" defaultValue={product?.sizes ?? ""} className="input" placeholder="XS, S, M, L, XL, 2XL" />
        </div>

        <div>
          <label htmlFor="badge" className="label">Badge</label>
          <input id="badge" name="badge" defaultValue={product?.badge ?? ""} className="input" placeholder="e.g. NEW, BEST SELLER" />
        </div>

        <div>
          <label htmlFor="badge_ms" className="label">Badge in Bahasa Melayu</label>
          <input id="badge_ms" name="badge_ms" lang="ms" defaultValue={product?.badge_ms ?? ""} className="input" placeholder="e.g. BAHARU, PALING LARIS" />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Description</label>
          <textarea id="description" name="description" rows={5} defaultValue={product?.description ?? ""} className="input" placeholder="Material, print type, minimum order, etc." />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description_ms" className="label">Description in Bahasa Melayu</label>
          <textarea id="description_ms" name="description_ms" lang="ms" rows={5} defaultValue={product?.description_ms ?? ""} className="input" />
          <p className="mt-1 text-xs text-muted">Shown on the Bahasa Melayu website. Leave empty to show the English there too.</p>
        </div>

        <div>
          <label htmlFor="sort_order" className="label">Display order</label>
          <input id="sort_order" name="sort_order" type="number" defaultValue={product?.sort_order ?? 0} className="input" />
          <p className="mt-1 text-xs text-muted">Lower numbers appear first.</p>
        </div>

        <div className="flex flex-col justify-center gap-3">
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="h-4 w-4 accent-[var(--color-blue)]" />
            Show on website
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="is_featured" defaultChecked={product?.is_featured ?? false} className="h-4 w-4 accent-[var(--color-blue)]" />
            Best seller (shown in the moving row on the home page)
          </label>
        </div>
      </section>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700">{state.error}</p>
      )}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving || uploading > 0}
          className="cut bg-blue px-7 py-3 font-semibold text-white transition hover:bg-cyan hover:text-ink disabled:opacity-60"
        >
          {saving ? "Saving…" : uploading > 0 ? "Wait for photos…" : product ? "Save changes" : "Add product"}
        </button>
        <Link href="/admin/products" className="text-sm text-muted hover:text-text">Cancel</Link>
      </div>
    </form>
  );
}
