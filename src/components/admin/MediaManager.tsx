"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { addMedia, deleteMedia, updateMedia } from "@/app/admin/actions";
import type { Media } from "@/lib/types";
import { uploadImages } from "@/lib/upload";
import { imageUrl } from "@/lib/utils";
import { ConfirmDelete } from "./ConfirmDelete";
import { ToggleSwitch } from "./ToggleSwitch";

/** Upload and manage one kind of photo (customer feedback, or team / on-site). */
export function MediaManager({
  kind,
  items,
  titleLabel,
  titlePlaceholder,
}: {
  kind: Media["kind"];
  items: Media[];
  titleLabel: string;
  titlePlaceholder: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const captionInput = useRef<HTMLInputElement>(null);
  const captionMsInput = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMessage(null);
    const { paths, error } = await uploadImages(Array.from(files), "media");
    if (paths.length) {
      const res = await addMedia(
        kind,
        paths,
        titleInput.current?.value ?? null,
        captionInput.current?.value ?? null,
        captionMsInput.current?.value ?? null,
      );
      if (res?.error) setMessage({ type: "error", text: res.error });
      else {
        setMessage({ type: error ? "error" : "success", text: error ?? res?.success ?? "Saved." });
        if (titleInput.current) titleInput.current.value = "";
        if (captionInput.current) captionInput.current.value = "";
        if (captionMsInput.current) captionMsInput.current.value = "";
      }
    } else if (error) {
      setMessage({ type: "error", text: error });
    }
    if (fileInput.current) fileInput.current.value = "";
    setBusy(false);
  }

  return (
    <div>
      <div className="grid gap-3 rounded-xl border border-line bg-panel p-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor={`${kind}-title`} className="label">{titleLabel} (optional)</label>
          <input ref={titleInput} id={`${kind}-title`} className="input" placeholder={titlePlaceholder} />
        </div>
        <div>
          <label htmlFor={`${kind}-caption`} className="label">Caption (optional)</label>
          <input ref={captionInput} id={`${kind}-caption`} className="input" placeholder="One short line" />
        </div>
        <div>
          <label htmlFor={`${kind}-caption-ms`} className="label">Caption in Bahasa Melayu</label>
          <input ref={captionMsInput} id={`${kind}-caption-ms`} lang="ms" className="input" placeholder="Satu baris ringkas" />
        </div>
        <label className={`cursor-pointer rounded-lg bg-blue px-5 py-2.5 text-center font-semibold text-white hover:bg-primary-hover ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "Uploading…" : "Choose photos"}
          <input ref={fileInput} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
        </label>
        <p className="text-xs text-muted sm:col-span-4">
          You can pick several photos at once. The name and captions above are added to each of them. An empty Bahasa
          Melayu caption shows the English one on the Malay website.
        </p>
        {message && (
          <p role={message.type === "error" ? "alert" : "status"} className={`text-sm sm:col-span-4 ${message.type === "error" ? "text-red-700" : "text-emerald-700"}`}>
            {message.text}
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-8 text-center text-muted">
          No photos yet. The section stays hidden on the website until you add one.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <MediaTile key={m.id} item={m} />
          ))}
        </ul>
      )}
    </div>
  );
}

function MediaTile({ item }: { item: Media }) {
  const [, startTransition] = useTransition();
  const label = item.title || item.caption || "this photo";

  return (
    <li className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="relative aspect-square bg-panel-2">
        <Image src={imageUrl(item.image_path)} alt={label} fill sizes="240px" className="object-cover" />
      </div>
      <div className="space-y-2 p-3">
        <input
          defaultValue={item.title ?? ""}
          placeholder="Name"
          aria-label="Name"
          className="input py-1.5 text-sm"
          onBlur={(e) => e.target.value !== (item.title ?? "") && startTransition(() => updateMedia(item.id, { title: e.target.value || null }))}
        />
        <input
          defaultValue={item.caption ?? ""}
          placeholder="Caption"
          aria-label="Caption"
          className="input py-1.5 text-sm"
          onBlur={(e) => e.target.value !== (item.caption ?? "") && startTransition(() => updateMedia(item.id, { caption: e.target.value || null }))}
        />
        <input
          defaultValue={item.caption_ms ?? ""}
          placeholder="Caption in Bahasa Melayu"
          aria-label="Caption in Bahasa Melayu"
          lang="ms"
          className="input py-1.5 text-sm"
          onBlur={(e) => e.target.value !== (item.caption_ms ?? "") && startTransition(() => updateMedia(item.id, { caption_ms: e.target.value || null }))}
        />
        <div className="flex items-center justify-between pt-1">
          <ToggleSwitch label="Show" checked={item.is_active} action={updateMedia.bind(null, item.id, { is_active: !item.is_active })} />
          <ConfirmDelete action={deleteMedia.bind(null, item.id)} message={`Delete ${label}?`} />
        </div>
      </div>
    </li>
  );
}
