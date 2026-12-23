"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET } from "@/lib/supabase/env";
import { QUOTE_MAX } from "@/lib/types";
import { AGES, COLLAR_FAMILIES, CUTS, FABRIC_FAMILIES, type SizeRow } from "@/lib/guide";
import { slugify } from "@/lib/utils";

export type FormState = { error?: string; success?: string } | undefined;

const text = (fd: FormData, key: string) => {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
};

// ---------- Bahasa Melayu text (DESIGN.md, Revision 13) ---------------------
// The owner's text has a Malay version in columns ending in _ms. Before
// supabase/migrations/2026-11-25-bahasa-melayu.sql has been run those columns don't exist:
// everything else still saves, and the message says what to run.

const MALAY_SETUP =
  "The Bahasa Melayu text wasn't saved yet: run supabase/migrations/2026-11-25-bahasa-melayu.sql in the Supabase SQL Editor once, then save again.";
const missingMalay = (error: { message: string } | null) => !!error && /_ms\b/.test(error.message);
function withoutMalay<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(Object.entries(row).filter(([key]) => !key.endsWith("_ms"))) as T;
}

// ---------- Login / logout ----------------------------------------------

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Wrong email or password." };

  redirect("/admin");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------- Products ------------------------------------------------------

/** Makes a slug that no other product uses, e.g. "team-jersey", "team-jersey-2". */
async function uniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "products" | "categories" | "fabrics",
  name: string,
  ignoreId?: string | null,
) {
  const base = slugify(name) || "item";
  const { data } = await supabase.from(table).select("id, slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).filter((r) => r.id !== ignoreId).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();

  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) return { error: "Product name is required." };

  // Prices aren't shown on the website (every order is quoted on WhatsApp), so price isn't saved here.

  let images: string[] = [];
  try {
    images = JSON.parse(String(formData.get("images") ?? "[]"));
    if (!Array.isArray(images)) images = [];
  } catch {
    images = [];
  }

  const values = {
    name,
    slug: await uniqueSlug(supabase, "products", name, id),
    category_id: text(formData, "category_id"),
    description: text(formData, "description"),
    description_ms: text(formData, "description_ms"),
    badge: text(formData, "badge"),
    badge_ms: text(formData, "badge_ms"),
    sizes: text(formData, "sizes"),
    images,
    is_featured: formData.get("is_featured") === "on",
    is_active: formData.get("is_active") === "on",
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    updated_at: new Date().toISOString(),
  };

  if (id) {
    // Delete photos that were removed in the form
    const { data: old } = await supabase.from("products").select("images").eq("id", id).single();
    const removed = (old?.images ?? []).filter((p: string) => !images.includes(p));
    if (removed.length) await supabase.storage.from(IMAGE_BUCKET).remove(removed);
  }

  const write = (row: typeof values) =>
    id ? supabase.from("products").update(row).eq("id", id) : supabase.from("products").insert(row);
  let { error } = await write(values);
  const malayLater = missingMalay(error);
  if (malayLater) ({ error } = await write(withoutMalay(values)));
  if (error) return { error: `Could not save: ${error.message}` };

  revalidatePath("/", "layout");
  // Saved, but the Malay boxes need the migration first: stay on the form and say so
  if (malayLater) return { error: `Saved. ${MALAY_SETUP}` };
  redirect("/admin/products?saved=1");
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("products").select("images").eq("id", id).single();
  if (data?.images?.length) await supabase.storage.from(IMAGE_BUCKET).remove(data.images);
  await supabase.from("products").delete().eq("id", id);
  revalidatePath("/", "layout");
}

export async function toggleProduct(id: string, field: "is_featured" | "is_active", value: boolean) {
  const { supabase } = await requireAdmin();
  await supabase.from("products").update({ [field]: value }).eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- Categories ----------------------------------------------------

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) return { error: "Category name is required." };

  // Sub-categories are one level deep: the parent must be a top-level category, and a category
  // that already has sub-categories can't itself go under another one
  const parentId = text(formData, "parent_id");
  if (parentId) {
    if (parentId === id) return { error: "A category can't sit under itself." };
    const { data: parent } = await supabase.from("categories").select("*").eq("id", parentId).maybeSingle();
    if (!parent) return { error: "That parent category no longer exists." };
    if (parent.parent_id) return { error: `"${parent.name}" is itself a sub-category. Choose a main category.` };
    if (id) {
      const { count } = await supabase.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id);
      if (count) return { error: "This category has its own sub-categories, so it can't go under another one." };
    }
  }

  const values = {
    name,
    slug: await uniqueSlug(supabase, "categories", name, id),
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    parent_id: parentId,
    name_ms: text(formData, "name_ms"),
  };

  const write = (row: Partial<typeof values>) =>
    id ? supabase.from("categories").update(row).eq("id", id) : supabase.from("categories").insert(row);
  let { error } = await write(values);
  const malayLater = missingMalay(error);
  if (malayLater) ({ error } = await write(withoutMalay(values)));
  // Before supabase/migrations/2026-11-24-subcategories.sql has been run there is no parent_id
  // column: a plain save still works, only placing a category under another one has to wait
  if (error?.message.includes("parent_id") && !parentId) {
    ({ error } = await write({ name: values.name, slug: values.slug, sort_order: values.sort_order }));
  }
  if (error) {
    if (error.message.includes("parent_id")) {
      return {
        error:
          "Sub-categories aren't set up yet. Run supabase/migrations/2026-11-24-subcategories.sql in the Supabase SQL Editor once, then save again.",
      };
    }
    return { error: `Could not save: ${error.message}` };
  }

  revalidatePath("/", "layout");
  if (malayLater) return { error: `${id ? "Category updated" : "Category added"}. ${MALAY_SETUP}` };
  return { success: id ? "Category updated." : "Category added." };
}

export async function deleteCategory(id: string) {
  const { supabase } = await requireAdmin();
  // Products in this category stay, but become "uncategorised"
  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- Settings ------------------------------------------------------

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();

  const facebook = text(formData, "facebook_url");
  if (facebook && !/^https?:\/\//i.test(facebook)) {
    return { error: "Facebook link must start with https://" };
  }

  const row = {
    id: 1,
    brand_name: text(formData, "brand_name") ?? "TurboPrint",
    tagline: text(formData, "tagline"),
    hero_title: text(formData, "hero_title"),
    hero_subtitle: text(formData, "hero_subtitle"),
    about: text(formData, "about"),
    whatsapp_number: text(formData, "whatsapp_number"),
    whatsapp_message: text(formData, "whatsapp_message"),
    facebook_url: facebook,
    updated_at: new Date().toISOString(),
  };
  const highlights = text(formData, "highlights");
  const malay = {
    tagline_ms: text(formData, "tagline_ms"),
    hero_title_ms: text(formData, "hero_title_ms"),
    hero_subtitle_ms: text(formData, "hero_subtitle_ms"),
    about_ms: text(formData, "about_ms"),
    highlights_ms: text(formData, "highlights_ms"),
  };

  let { error } = await supabase.from("settings").upsert({ ...row, highlights, ...malay });
  const malayLater = missingMalay(error);
  if (malayLater) ({ error } = await supabase.from("settings").upsert({ ...row, highlights }));

  // Databases created before the "highlights" column existed: save everything else.
  let missingColumn = false;
  if (error && error.message.includes("highlights")) {
    missingColumn = true;
    ({ error } = await supabase.from("settings").upsert(row));
  }
  if (error) return { error: `Could not save: ${error.message}` };

  revalidatePath("/", "layout");
  if (malayLater) return { error: `Settings saved. ${MALAY_SETUP}` };
  if (missingColumn) {
    return {
      success:
        "Settings saved, except the home page highlights. To turn those on, run supabase/migrations/2026-11-21-highlights.sql in the Supabase SQL Editor once.",
    };
  }
  return { success: "Settings saved. The website is updated." };
}

// ---------- Photos: team / on-site --------------------------------------

// Message screenshots were taken out on 2026-12-23 (DESIGN.md, Revision 27): feedback is now the
// customers' own words (Admin > Feedback), so only team photos are left here.
const MEDIA_KINDS = ["team"] as const;

/** Adds photos that the browser has already uploaded to storage (one row per photo). */
export async function addMedia(
  kind: string,
  paths: string[],
  title: string | null,
  caption: string | null,
  captionMs: string | null = null,
): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!MEDIA_KINDS.includes(kind as (typeof MEDIA_KINDS)[number])) return { error: "Unknown photo type." };
  const clean = paths.filter((p) => typeof p === "string" && p.startsWith("media/"));
  if (!clean.length) return { error: "Choose at least one photo." };

  // New photos go to the end of the list
  const { data: last } = await supabase
    .from("media")
    .select("sort_order")
    .eq("kind", kind)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.sort_order ?? 0) + 1;

  const rows = clean.map((image_path, i) => ({
    kind,
    image_path,
    title: title?.trim() || null,
    caption: caption?.trim() || null,
    caption_ms: captionMs?.trim() || null,
    sort_order: start + i,
  }));
  let { error } = await supabase.from("media").insert(rows);
  const malayLater = missingMalay(error);
  if (malayLater) ({ error } = await supabase.from("media").insert(rows.map((r) => withoutMalay(r))));
  if (error) {
    await supabase.storage.from(IMAGE_BUCKET).remove(clean); // don't leave orphaned files behind
    return {
      error: error.message.includes("media")
        ? "Photos aren't set up yet. Run supabase/migrations/2026-11-22-feedback-team-faqs.sql in the Supabase SQL Editor once."
        : `Could not save: ${error.message}`,
    };
  }

  revalidatePath("/", "layout");
  const added = clean.length === 1 ? "Photo added." : `${clean.length} photos added.`;
  if (malayLater && captionMs?.trim()) return { error: `${added} ${MALAY_SETUP}` };
  return { success: added };
}

export async function updateMedia(
  id: string,
  values: { title?: string | null; caption?: string | null; caption_ms?: string | null; is_active?: boolean; sort_order?: number },
) {
  const { supabase } = await requireAdmin();
  await supabase.from("media").update(values).eq("id", id);
  revalidatePath("/", "layout");
}

export async function deleteMedia(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("media").select("image_path").eq("id", id).single();
  if (data?.image_path) await supabase.storage.from(IMAGE_BUCKET).remove([data.image_path]);
  await supabase.from("media").delete().eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- FAQs ----------------------------------------------------------

export async function saveFaq(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const question = text(formData, "question");
  const answer = text(formData, "answer");
  if (!question || !answer) return { error: "Write both the question and the answer." };

  const values = {
    question,
    answer,
    question_ms: text(formData, "question_ms"),
    answer_ms: text(formData, "answer_ms"),
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    is_active: id ? formData.get("is_active") === "on" : true,
  };
  const write = (row: Partial<typeof values>) =>
    id ? supabase.from("faqs").update(row).eq("id", id) : supabase.from("faqs").insert(row);
  let { error } = await write(values);
  const malayLater = missingMalay(error);
  if (malayLater) ({ error } = await write(withoutMalay(values)));
  if (error) {
    return {
      error: error.message.includes("faqs")
        ? "FAQs aren't set up yet. Run supabase/migrations/2026-11-22-feedback-team-faqs.sql in the Supabase SQL Editor once."
        : `Could not save: ${error.message}`,
    };
  }

  revalidatePath("/", "layout");
  if (malayLater) return { error: `${id ? "FAQ updated" : "FAQ added"}. ${MALAY_SETUP}` };
  return { success: id ? "FAQ updated." : "FAQ added." };
}

export async function deleteFaq(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("faqs").delete().eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- Customer feedback in their own words (DESIGN.md, Revision 18) --------------------

const TESTIMONIALS_SETUP =
  "Customer feedback isn't set up yet. Run supabase/migrations/2026-11-26-testimonials.sql in the Supabase SQL Editor once.";

export async function saveTestimonial(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const quote = text(formData, "quote");
  const quoteMs = text(formData, "quote_ms");
  if (!name) return { error: "Write the customer's name, as they agreed to be named." };
  if (!quote && !quoteMs) return { error: "Write their words, in English or in Bahasa Melayu (or both)." };
  // The home page shows each customer's words on a card, so they have to fit on it
  if ((quote?.length ?? 0) > QUOTE_MAX || (quoteMs?.length ?? 0) > QUOTE_MAX)
    return { error: `Their words can be up to ${QUOTE_MAX} characters in each language, so they fit on a card. Keep the part that matters most.` };

  const values = {
    name,
    detail: text(formData, "detail"),
    detail_ms: text(formData, "detail_ms"),
    quote,
    quote_ms: quoteMs,
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    is_active: id ? formData.get("is_active") === "on" : true,
  };
  const { error } = id
    ? await supabase.from("testimonials").update(values).eq("id", id)
    : await supabase.from("testimonials").insert(values);
  if (error) return { error: error.message.includes("testimonials") ? TESTIMONIALS_SETUP : `Could not save: ${error.message}` };

  revalidatePath("/", "layout");
  return { success: id ? "Feedback updated." : "Feedback added." };
}

export async function deleteTestimonial(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("testimonials").delete().eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- Jersey Guide (DESIGN.md, Revision 27) ------------------------------------------
// The price list, fabrics, collar types and size charts. Until
// supabase/migrations/2026-12-23-jersey-guide.sql has run, the website shows the built-in guide
// and every save here says what to run.

const GUIDE_SETUP =
  "The Jersey Guide isn't set up yet. Run supabase/migrations/2026-12-23-jersey-guide.sql in the Supabase SQL Editor once, then save again.";
const guideMissing = (error: { message: string; code?: string } | null) =>
  !!error &&
  (error.code === "42P01" ||
    error.code === "PGRST205" ||
    /price_tiers|price_addons|fabrics|collars|size_charts|price_list_on|price_note/.test(error.message));
const guideError = (error: { message: string; code?: string }) => (guideMissing(error) ? GUIDE_SETUP : `Could not save: ${error.message}`);

/** A price in ringgit from a form box: a number from 0, rounded to sen; null when empty or not a number */
function ringgit(value: unknown) {
  const raw = String(value ?? "").trim();
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
}

/** Only photos this Admin uploaded for the guide (the browser sends the storage path) */
const guidePhoto = (fd: FormData, key = "image_path") => {
  const path = text(fd, key);
  return path && path.startsWith("guide/") ? path : null;
};

/** Removes a guide photo that was replaced or taken off, once the new one is saved */
async function dropOldPhoto(supabase: Awaited<ReturnType<typeof createClient>>, oldPath: string | null | undefined, newPath: string | null) {
  if (oldPath && oldPath !== newPath && oldPath.startsWith("guide/")) await supabase.storage.from(IMAGE_BUCKET).remove([oldPath]);
}

/**
 * Swaps a whole list (quantity steps or add-ons): the new rows go in first and the old ones come
 * out after, so a failed save never leaves the Jersey Guide without prices.
 */
async function replaceRows(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "price_tiers" | "price_addons",
  rows: Record<string, unknown>[],
) {
  const { data: old, error: readError } = await supabase.from(table).select("id");
  if (readError) return guideError(readError);
  if (rows.length) {
    const { error } = await supabase.from(table).insert(rows);
    if (error) return guideError(error);
  }
  const ids = (old ?? []).map((r: { id: string }) => r.id);
  if (ids.length) {
    const { error } = await supabase.from(table).delete().in("id", ids);
    if (error) return guideError(error);
  }
  return null;
}

/** The price list: quantity steps, add-ons, the line under them, and whether it shows at all */
export async function saveGuidePrices(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  let input: { tiers?: { min_qty?: unknown; price?: unknown }[]; addons?: { name?: unknown; name_ms?: unknown; price?: unknown }[] };
  try {
    input = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Could not read the price list. Refresh the page and try again." };
  }

  const tiers: { min_qty: number; price: number }[] = [];
  for (const [i, tier] of (input.tiers ?? []).entries()) {
    const min = Number(String(tier.min_qty ?? "").trim());
    const price = ringgit(tier.price);
    if (!Number.isInteger(min) || min < 1) return { error: `Quantity step ${i + 1}: write the number of pieces it starts at (a whole number, from 1).` };
    if (price === null) return { error: `Quantity step ${i + 1}: write the price per piece in RM, for example 29 or 27.50.` };
    if (tiers.some((t) => t.min_qty === min)) return { error: `Two quantity steps start at ${min} pieces. Give each step its own number.` };
    tiers.push({ min_qty: min, price });
  }

  const addons: { name: string; name_ms: string | null; price: number; sort_order: number; is_active: boolean }[] = [];
  for (const [i, addon] of (input.addons ?? []).entries()) {
    const name = String(addon.name ?? "").trim();
    const nameMs = String(addon.name_ms ?? "").trim();
    const price = ringgit(addon.price);
    if (!name) return { error: `Add-on ${i + 1}: write its name, for example Collar.` };
    if (price === null) return { error: `${name}: write the extra price in RM, for example 5.` };
    addons.push({ name, name_ms: nameMs || null, price, sort_order: i + 1, is_active: true });
  }

  const listOn = formData.get("price_list_on") === "on";
  if (listOn && tiers.length === 0) return { error: "Add at least one quantity step, or turn the price list off." };

  // Settings first: before the migration this is the save that fails, and nothing else is touched
  const { error: settingsError } = await supabase
    .from("settings")
    .update({
      price_list_on: listOn,
      price_note: text(formData, "price_note"),
      price_note_ms: text(formData, "price_note_ms"),
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);
  if (settingsError) return { error: guideError(settingsError) };

  const tiersFailed = await replaceRows(supabase, "price_tiers", tiers);
  if (tiersFailed) return { error: tiersFailed };
  const addonsFailed = await replaceRows(supabase, "price_addons", addons);
  if (addonsFailed) return { error: addonsFailed };

  revalidatePath("/", "layout");
  return { success: listOn ? "Price list saved. The Jersey Guide shows it now." : "Price list saved. It's hidden on the Jersey Guide." };
}

const PRICE_MODES = ["included", "upgrade", "ask"] as const;

export async function saveFabric(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const family = text(formData, "family");
  const priceMode = text(formData, "price_mode");
  if (!name) return { error: "Write the fabric's name, as customers know it." };
  if (!FABRIC_FAMILIES.some((f) => f.id === family)) return { error: "Choose the fabric's group." };
  if (!PRICE_MODES.includes(priceMode as (typeof PRICE_MODES)[number])) return { error: "Choose how the fabric is priced." };
  const upgrade = ringgit(formData.get("upgrade_price"));
  if (priceMode === "upgrade" && upgrade === null) return { error: "Write the upgrade price in RM, for example 4." };

  const imagePath = guidePhoto(formData);
  const values = {
    name,
    family,
    description: text(formData, "description"),
    description_ms: text(formData, "description_ms"),
    price_mode: priceMode,
    upgrade_price: priceMode === "upgrade" ? upgrade : null,
    image_path: imagePath,
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    is_active: id ? formData.get("is_active") === "on" : true,
  };

  if (id) {
    const { data: old } = await supabase.from("fabrics").select("image_path").eq("id", id).maybeSingle();
    const { error } = await supabase.from("fabrics").update(values).eq("id", id);
    if (error) return { error: guideError(error) };
    await dropOldPhoto(supabase, old?.image_path, imagePath);
  } else {
    const slug = await uniqueSlug(supabase, "fabrics", name);
    const { error } = await supabase.from("fabrics").insert({ ...values, slug });
    if (error) return { error: guideError(error) };
  }

  revalidatePath("/", "layout");
  return { success: id ? `${name} updated.` : `${name} added.` };
}

export async function deleteFabric(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("fabrics").select("image_path").eq("id", id).maybeSingle();
  await supabase.from("fabrics").delete().eq("id", id);
  await dropOldPhoto(supabase, data?.image_path, null);
  revalidatePath("/", "layout");
}

export async function saveCollar(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const code = text(formData, "code")?.toUpperCase().replace(/\s+/g, "") ?? null;
  const name = text(formData, "name");
  const family = text(formData, "family");
  if (!code || !/^[A-Z0-9-]{1,10}$/.test(code)) return { error: "Write the collar's code, for example V07: letters and numbers, up to 10." };
  if (!name) return { error: "Write the collar's name, for example V-Neck Zip." };
  if (!COLLAR_FAMILIES.some((f) => f.id === family)) return { error: "Choose the collar's group." };

  const imagePath = guidePhoto(formData);
  const values = {
    code,
    name,
    family,
    is_new: formData.get("is_new") === "on",
    image_path: imagePath,
    sort_order: Number(text(formData, "sort_order") ?? 0) || 0,
    is_active: id ? formData.get("is_active") === "on" : true,
  };

  const { data: old } = id ? await supabase.from("collars").select("image_path").eq("id", id).maybeSingle() : { data: null };
  const { error } = id ? await supabase.from("collars").update(values).eq("id", id) : await supabase.from("collars").insert(values);
  if (error) {
    if (error.code === "23505") return { error: `Another collar already uses the code ${code}. Each collar needs its own code.` };
    return { error: guideError(error) };
  }
  await dropOldPhoto(supabase, old?.image_path, imagePath);

  revalidatePath("/", "layout");
  return { success: id ? `${code} updated.` : `${code} added.` };
}

export async function deleteCollar(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("collars").select("image_path").eq("id", id).maybeSingle();
  await supabase.from("collars").delete().eq("id", id);
  await dropOldPhoto(supabase, data?.image_path, null);
  revalidatePath("/", "layout");
}

/** One size chart (a cut for adults or kids): its rows in inches, and the picture to download */
export async function saveSizeChart(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const cut = text(formData, "cut");
  const age = text(formData, "age");
  if (!CUTS.some((c) => c.id === cut) || !AGES.some((a) => a.id === age)) return { error: "Choose a chart first." };

  let input: { size?: unknown; chest?: unknown; length?: unknown; sleeve?: unknown }[];
  try {
    input = JSON.parse(String(formData.get("rows") ?? ""));
  } catch {
    return { error: "Could not read the chart. Refresh the page and try again." };
  }
  if (!Array.isArray(input) || input.length === 0) return { error: "A chart needs at least one size." };

  const rows: SizeRow[] = [];
  for (const [i, row] of input.entries()) {
    const size = String(row.size ?? "").trim().toUpperCase();
    if (!size || size.length > 8) return { error: `Row ${i + 1}: write the size, for example M or 2XL.` };
    if (rows.some((r) => r.size === size)) return { error: `The size ${size} is in the chart twice.` };
    const inches = (v: unknown) => {
      const n = Number(String(v ?? "").trim());
      return String(v ?? "").trim() !== "" && Number.isFinite(n) && n > 0 && n <= 100 ? Math.round(n * 10) / 10 : null;
    };
    const chest = inches(row.chest), length = inches(row.length), sleeve = inches(row.sleeve);
    if (chest === null || length === null || sleeve === null)
      return { error: `${size}: write the chest, length and sleeve in inches, for example 20 or 20.5.` };
    rows.push({ size, chest, length, sleeve });
  }

  const imagePath = guidePhoto(formData);
  const { data: old, error: readError } = await supabase.from("size_charts").select("image_path").eq("cut", cut!).eq("age", age!).maybeSingle();
  if (readError) return { error: guideError(readError) };
  const { error } = await supabase
    .from("size_charts")
    .upsert({ cut, age, rows, image_path: imagePath, updated_at: new Date().toISOString() }, { onConflict: "cut,age" });
  if (error) return { error: guideError(error) };
  await dropOldPhoto(supabase, old?.image_path, imagePath);

  revalidatePath("/", "layout");
  return { success: "Chart saved. The Jersey Guide is updated." };
}

/** Back to the built-in chart and its original picture */
export async function resetSizeChart(cut: string, age: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("size_charts").select("image_path").eq("cut", cut).eq("age", age).maybeSingle();
  await supabase.from("size_charts").delete().eq("cut", cut).eq("age", age);
  await dropOldPhoto(supabase, data?.image_path, null);
  revalidatePath("/", "layout");
}
