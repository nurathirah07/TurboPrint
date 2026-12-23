"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_BUCKET } from "@/lib/supabase/env";
import { uploadImages } from "@/lib/upload";
import { imageUrl } from "@/lib/utils";

/**
 * One photo for a Jersey Guide item. It uploads straight to storage (guide/…) when chosen and goes
 * with the form as `image_path`; the server removes the old one once the form is saved. Without a
 * photo, `fallback` shows what the website shows instead (the site's own photo, a line drawing…).
 */
export function PhotoField({
  label,
  initial,
  fallback,
  fallbackNote,
  hint,
  name = "image_path",
}: {
  label: string;
  initial: string | null;
  fallback?: React.ReactNode;
  fallbackNote: string;
  hint?: string;
  name?: string;
}) {
  const [path, setPath] = useState<string | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Uploaded here but not saved yet: safe to delete straight away when replaced or removed
  const fresh = useRef<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);

  const dropFresh = (p: string | null) => {
    if (p && fresh.current.has(p)) {
      createClient().storage.from(IMAGE_BUCKET).remove([p]);
      fresh.current.delete(p);
    }
  };

  async function choose(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose a photo: a JPG, PNG or WebP file.");
      return;
    }
    setBusy(true);
    setError(null);
    const { paths, error: failed } = await uploadImages([file], "guide");
    setBusy(false);
    if (input.current) input.current.value = "";
    if (failed || !paths[0]) {
      setError(failed ?? "The photo didn't upload. Try again.");
      return;
    }
    dropFresh(path);
    fresh.current.add(paths[0]);
    setPath(paths[0]);
  }

  function remove() {
    dropFresh(path);
    setPath(null);
  }

  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex items-center gap-4">
        <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-panel-2 text-text">
          {path ? <Image src={imageUrl(path)} alt="" fill sizes="96px" className="object-cover" /> : fallback}
        </div>
        <div className="space-y-2 text-sm">
          <p className="text-muted">{path ? "Your photo. Save to show it on the website." : fallbackNote}</p>
          <div className="flex flex-wrap gap-4">
            <label className="cursor-pointer font-medium text-cyan hover:underline focus-within:underline focus-within:outline-2 focus-within:outline-offset-2">
              {busy ? "Uploading…" : path ? "Change photo" : "Upload photo"}
              <input
                ref={input}
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={(e) => choose(e.target.files)}
                className="sr-only"
              />
            </label>
            {path && (
              <button type="button" onClick={remove} className="font-medium text-red-400 hover:underline">
                Remove photo
              </button>
            )}
          </div>
          {hint && <p className="text-xs text-muted">{hint}</p>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>
      </div>
      <input type="hidden" name={name} value={path ?? ""} />
    </div>
  );
}
