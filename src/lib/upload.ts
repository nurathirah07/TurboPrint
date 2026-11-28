"use client";

import { createClient } from "@/lib/supabase/client";
import { IMAGE_BUCKET } from "@/lib/supabase/env";

const MAX_SIDE = 1600; // photos are resized so they load fast and save storage

/** Shrinks a photo in the browser and converts it to WebP (keeps transparency) before uploading. */
export async function compress(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

/**
 * Compresses and uploads photos to the product-images bucket under `folder/`.
 * Returns the storage paths that uploaded, plus the first error (if any).
 */
export async function uploadImages(files: File[], folder: string): Promise<{ paths: string[]; error: string | null }> {
  const supabase = createClient();
  const paths: string[] = [];
  let error: string | null = null;

  await Promise.all(
    files
      .filter((f) => f.type.startsWith("image/"))
      .map(async (file) => {
        const blob = await compress(file);
        const ext = blob.type === "image/webp" ? "webp" : file.name.split(".").pop() || "jpg";
        const path = `${folder}/${crypto.randomUUID()}.${ext}`;
        const { error: err } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000" });
        if (err) error ??= `Upload failed: ${err.message}`;
        else paths.push(path);
      }),
  );
  return { paths, error };
}
