import { IMAGE_BUCKET, SUPABASE_URL } from "./supabase/env";

/** Public URL of a photo stored in the product-images bucket. */
export function imageUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}

/** Turns "012-345 6789" or "+60 12-345 6789" into "60123456789" for wa.me links. */
export function normalizePhone(raw: string | null | undefined) {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "6" + digits; // Malaysian local number
  return digits || null;
}

export function whatsappLink(number: string | null | undefined, message?: string | null) {
  const phone = normalizePhone(number);
  if (!phone) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${phone}${text}`;
}

/** Greeting for messages about one design, e.g. from a product page (the owner keeps "Assalamualaikum" here). */
export const designIntro = (brand: string, design: string) =>
  `Assalamualaikum & Hi ${brand}! Saya berminat dengan rekaan "${design}".`;

/**
 * The pre-typed WhatsApp message (the owner's template, in Malay, 2026-11-25). The customer fills
 * in the blanks inside WhatsApp before pressing send, so every enquiry arrives in the same shape:
 *
 *   Hi TurboPrint! Saya nak bertanya berkenaan produk anda (from website).
 *
 *   Sila isi maklumat di bawah
 *
 *   Nama:
 *   Kuantiti baju:
 *   Jenis Collar:
 *   Tarikh anggaran baju diperlukan:
 *
 *   Kami akan kongsikan harga dan details secepat mungkin.
 *
 * "(from website)" is added unless the first line already mentions the website: before its
 * closing full stop ("…rekaan "Sport A001" (from website).") or at the end.
 * Known answers can be filled in: `quantity` goes after "Kuantiti baju:", and chosen
 * `sizes` add a "Saiz:" line under it.
 */
export function orderMessage(intro: string, prefilled: { quantity?: number | string; sizes?: string } = {}) {
  const first = intro.trim();
  const tagged = /website/i.test(first)
    ? first
    : first.endsWith(".")
      ? `${first.slice(0, -1)} (from website).`
      : `${first} (from website)`;
  return [
    tagged,
    "",
    "Sila isi maklumat di bawah",
    "",
    "Nama: ",
    `Kuantiti baju: ${prefilled.quantity ?? ""}`,
    ...(prefilled.sizes ? [`Saiz: ${prefilled.sizes}`] : []),
    "Jenis Collar: ",
    "Tarikh anggaran baju diperlukan: ",
    "",
    "Kami akan kongsikan harga dan details secepat mungkin.",
  ].join("\n");
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
