/**
 * The Jersey Guide: its shapes, its rules, and the content it started with.
 *
 * Since Revision 27 the content lives in the database and is edited in Admin > Jersey Guide: the
 * price list, the fabrics, the collar types and the size charts. What is written here is the
 * starting content. The website uses it only while those tables aren't set up yet
 * (supabase/migrations/2026-12-23-jersey-guide.sql), and it decides which pictures are built in.
 * Every measurement is in inches, taken with the jersey laid flat.
 */

export type Cut = "short-sleeve" | "long-sleeve" | "muslimah";
export type Age = "adults" | "kids";
export type Unit = "in" | "cm";
export type Dimension = "chest" | "length" | "sleeve";
export type SizeRow = { size: string; chest: number; length: number; sleeve: number };
export type SizeCharts = Record<Cut, Record<Age, SizeRow[]>>;

export const CUTS: { id: Cut; name: string }[] = [
  { id: "short-sleeve", name: "Short sleeve" },
  { id: "long-sleeve", name: "Long sleeve" },
  { id: "muslimah", name: "Muslimah" },
];

export const AGES: { id: Age; name: string }[] = [
  { id: "adults", name: "Adults" },
  { id: "kids", name: "Kids" },
];

/** The size picked when a chart first opens: M or 26 when the chart has it, else the middle row */
export function startSize(rows: SizeRow[], age: Age) {
  const preferred = age === "adults" ? "M" : "26";
  return rows.find((r) => r.size === preferred)?.size ?? rows[Math.floor(rows.length / 2)]?.size ?? "";
}

// [size, chest, length, sleeve]
type Row = [string, number, number, number];
const rows = (list: Row[]): SizeRow[] => list.map(([size, chest, length, sleeve]) => ({ size, chest, length, sleeve }));

/** The size charts as they were drawn on the owner's chart pictures (public/guide/size-charts) */
export const SIZE_CHARTS: SizeCharts = {
  "short-sleeve": {
    adults: rows([
      ["XS", 18, 25, 7], ["S", 19, 26, 7.5], ["M", 20, 27, 8], ["L", 21, 28, 8.5],
      ["XL", 22, 29, 9], ["2XL", 23, 30, 9.5], ["3XL", 24, 31, 10], ["4XL", 25, 32, 10.5],
      ["5XL", 26, 33, 11], ["6XL", 27, 34, 11.5], ["7XL", 28, 35, 12], ["8XL", 29, 36, 12.5],
      ["9XL", 30, 37, 13], ["10XL", 31, 38, 13.5], ["11XL", 32, 39, 14], ["12XL", 33, 40, 14.5],
    ]),
    kids: rows([
      ["20", 10, 15, 4], ["22", 11, 16, 4], ["24", 12, 17, 5], ["26", 13, 18, 5],
      ["28", 14, 19, 6], ["30", 15, 20, 6], ["32", 16, 21, 7], ["34", 17, 22, 7],
    ]),
  },
  "long-sleeve": {
    adults: rows([
      ["XS", 18, 25, 21], ["S", 19, 26, 21.5], ["M", 20, 27, 22], ["L", 21, 28, 22.5],
      ["XL", 22, 29, 23], ["2XL", 23, 30, 23.5], ["3XL", 24, 31, 24], ["4XL", 25, 32, 24.5],
      ["5XL", 26, 33, 25], ["6XL", 27, 34, 25.5], ["7XL", 28, 35, 26], ["8XL", 29, 36, 26.5],
      ["9XL", 30, 37, 27], ["10XL", 31, 38, 27.5], ["11XL", 32, 39, 28], ["12XL", 33, 40, 28.5],
    ]),
    kids: rows([
      ["20", 10, 15, 13], ["22", 11, 16, 13.5], ["24", 12, 17, 14], ["26", 13, 18, 14.5],
      ["28", 14, 19, 15], ["30", 15, 20, 15.5], ["32", 16, 21, 16], ["34", 17, 22, 16.5],
    ]),
  },
  muslimah: {
    adults: rows([
      ["XS", 18, 33, 21], ["S", 19, 34, 21.5], ["M", 20, 35, 22], ["L", 21, 36, 22.5],
      ["XL", 22, 37, 23], ["2XL", 23, 38, 23.5], ["3XL", 24, 39, 24], ["4XL", 25, 40, 24.5],
      ["5XL", 26, 41, 25], ["6XL", 27, 42, 25.5], ["7XL", 28, 43, 26], ["8XL", 29, 44, 26.5],
      ["9XL", 30, 45, 27], ["10XL", 31, 46, 27.5], ["11XL", 32, 47, 28], ["12XL", 33, 48, 28.5],
    ]),
    kids: rows([
      ["20", 10, 19, 13], ["22", 11, 20, 13.5], ["24", 12, 21, 14], ["26", 13, 22, 14.5],
      ["28", 14, 23, 15], ["30", 15, 24, 15.5], ["32", 16, 25, 16], ["34", 17, 26, 16.5],
    ]),
  },
};

/** The owner's original chart picture for one cut and age */
export const chartImage = (cut: Cut, age: Age) => `/guide/size-charts/${cut}-${age}.jpg`;

/** True when a chart's numbers are still the original ones, so the original picture still matches */
export function sameAsOriginal(cut: Cut, age: Age, list: SizeRow[]) {
  const original = SIZE_CHARTS[cut][age];
  return (
    original.length === list.length &&
    original.every((r, i) => r.size === list[i].size && r.chest === list[i].chest && r.length === list[i].length && r.sleeve === list[i].sleeve)
  );
}

export const cutName = (cut: Cut) => CUTS.find((c) => c.id === cut)!.name;
export const ageName = (age: Age) => AGES.find((a) => a.id === age)!.name;

/** A measurement in the chosen unit: inches as charted (7.5), or cm rounded to a whole number. */
export function measure(inches: number, unit: Unit) {
  if (unit === "cm") return String(Math.round(inches * 2.54));
  return Number.isInteger(inches) ? String(inches) : inches.toFixed(1);
}

/** Reads ?cut=&age=&unit= from the address, falling back to short sleeve, adults, inches. */
export function parseChoice(params: { cut?: string | null; age?: string | null; unit?: string | null }) {
  const cut = CUTS.some((c) => c.id === params.cut) ? (params.cut as Cut) : "short-sleeve";
  const age = AGES.some((a) => a.id === params.age) ? (params.age as Age) : "adults";
  const unit: Unit = params.unit === "cm" ? "cm" : "in";
  return { cut, age, unit };
}

// ---------- Prices ----------------------------------------------------------------------------------

/** One quantity step: from min_qty pieces, price per piece (up to the next step's quantity) */
export type PriceTier = { id: string; min_qty: number; price: number };
export type PriceAddon = { id: string; name: string; name_ms?: string | null; price: number; sort_order: number; is_active: boolean };

/** The owner's price poster (2026-12) */
export const DEFAULT_TIERS: PriceTier[] = [
  { id: "t1", min_qty: 1, price: 29 },
  { id: "t5", min_qty: 5, price: 27 },
  { id: "t30", min_qty: 30, price: 25 },
  { id: "t100", min_qty: 100, price: 23 },
  { id: "t300", min_qty: 300, price: 21 },
  { id: "t500", min_qty: 500, price: 19 },
];
export const DEFAULT_ADDONS: PriceAddon[] = [
  { id: "a1", name: "Collar", name_ms: "Kolar", price: 5, sort_order: 1, is_active: true },
  { id: "a2", name: "Long sleeve", name_ms: "Lengan panjang", price: 3, sort_order: 2, is_active: true },
  { id: "a3", name: "Muslimah", name_ms: "Muslimah", price: 9, sort_order: 3, is_active: true },
];
export const DEFAULT_PRICE_NOTE = {
  en: "In a hurry? Ask us on WhatsApp – urgent orders can be ready in 1 day.",
  ms: "Perlu cepat? Tanya kami di WhatsApp – order urgent boleh siap dalam 1 hari.",
};

/** RM29, or RM27.50 when there are cents */
export const rm = (amount: number) => `RM${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;

/** Each step with the quantity it runs up to (the next step's quantity minus one; the last has none) */
export function tierRanges(tiers: PriceTier[]) {
  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty);
  return sorted.map((t, i) => ({ ...t, max_qty: sorted[i + 1] ? sorted[i + 1].min_qty - 1 : null }));
}

// ---------- Fabrics ---------------------------------------------------------------------------------

/** Fabrics grouped by how they feel, like the collars by family (names in the dictionaries) */
export type FabricFamily = "mesh" | "smooth" | "textured";
export const FABRIC_FAMILIES: { id: FabricFamily; name: string }[] = [
  { id: "mesh", name: "Mesh" },
  { id: "smooth", name: "Smooth" },
  { id: "textured", name: "Textured" },
];

/** included: no extra charge · upgrade: +upgrade_price per piece · ask: price on WhatsApp */
export type PriceMode = "included" | "upgrade" | "ask";

export type GuideFabric = {
  id: string;
  slug: string;
  name: string;
  family: FabricFamily;
  description: string | null;
  description_ms?: string | null;
  image_path: string | null;
  price_mode: PriceMode;
  upgrade_price: number | null;
  sort_order: number;
  is_active: boolean;
};

/**
 * The site's own fabric photos (public/guide/fabrics/<slug>.webp): generated close-ups in one
 * colour each, only to tell the fabrics apart. A fabric without one shows its uploaded photo.
 */
export const BUILT_IN_FABRIC_PHOTOS = ["eyelet", "mini-eyelet", "interlock", "ultron", "diamond", "rjpk", "jacquard", "lycra"];
export const fabricImage = (slug: string) => (BUILT_IN_FABRIC_PHOTOS.includes(slug) ? `/guide/fabrics/${slug}.webp` : null);

const fabric = (
  slug: string, name: string, family: FabricFamily, price_mode: PriceMode, upgrade_price: number | null, sort_order: number,
  description: string, description_ms: string,
): GuideFabric => ({ id: slug, slug, name, family, description, description_ms, image_path: null, price_mode, upgrade_price, sort_order, is_active: true });

export const DEFAULT_FABRICS: GuideFabric[] = [
  fabric("eyelet", "Eyelet", "mesh", "included", null, 1,
    "Mesh with small holes all over, so air moves through it. Light and cool.",
    "Fabrik jaring dengan lubang kecil di seluruh permukaan, jadi udara mudah keluar masuk. Ringan dan sejuk."),
  fabric("mini-eyelet", "Mini Eyelet", "mesh", "included", null, 2,
    "Like eyelet, with smaller holes set closer together. Smoother to look at and touch.",
    "Seperti eyelet, tetapi lubangnya lebih kecil dan rapat. Lebih licin dilihat dan disentuh."),
  fabric("interlock", "Interlock", "smooth", "included", null, 3,
    "A smooth, dense knit with no holes. Soft, with a solid feel.",
    "Kain kait yang licin dan padat, tanpa lubang. Lembut dan terasa kukuh."),
  fabric("ultron", "Ultron", "smooth", "ask", null, 4,
    "Smooth and silky, with a soft sheen. Light and flowing.",
    "Licin seperti sutera, dengan kilauan lembut. Ringan dan beralun."),
  fabric("lycra", "Lycra", "smooth", "upgrade", 13, 5,
    "Stretchy and smooth, so it moves with you and keeps its shape.",
    "Kain regang yang licin, bergerak bersama badan dan kekal bentuknya."),
  fabric("diamond", "Diamond", "textured", "upgrade", 4, 6,
    "Small raised diamonds knitted into the fabric. Textured and solid.",
    "Corak berlian kecil yang timbul, dikait terus pada kain. Bertekstur dan kukuh."),
  fabric("rjpk", "RJPK", "textured", "upgrade", 4, 7,
    "A fine ribbed texture with a sturdy, structured feel.",
    "Tekstur rib yang halus, dengan rasa yang tebal dan kemas."),
  fabric("jacquard", "Jacquard", "textured", "ask", null, 8,
    "A pattern knitted into the fabric itself, in the same colour as the fabric.",
    "Corak yang dikait terus pada kain, sewarna dengan kain itu sendiri."),
];

// ---------- Collars ---------------------------------------------------------------------------------

export type CollarFamily = "round" | "v" | "retro" | "mandarin";

export const COLLAR_FAMILIES: { id: CollarFamily; name: string }[] = [
  { id: "round", name: "Round neck" },
  { id: "v", name: "V-neck" },
  { id: "retro", name: "Retro collar" },
  { id: "mandarin", name: "Mandarin & collared" },
];

/** The code is what customers type on WhatsApp ("V03"). Codes with a line drawing: CollarArt. */
export type GuideCollar = {
  id: string;
  code: string;
  name: string;
  family: CollarFamily;
  is_new: boolean;
  image_path: string | null;
  sort_order: number;
  is_active: boolean;
};

const collar = (code: string, name: string, family: CollarFamily, sort_order: number, is_new = false): GuideCollar => ({
  id: code, code, name, family, is_new, image_path: null, sort_order, is_active: true,
});

export const DEFAULT_COLLARS: GuideCollar[] = [
  collar("R01", "Round Neck Zip", "round", 1, true),
  collar("R02", "Round Neck 2 Button", "round", 2, true),
  collar("R03", "Round Neck Stub", "round", 3),
  collar("R04", "Round Neck Cross", "round", 4, true),
  collar("V01", "V-Neck Diamond", "v", 5),
  collar("V02", "V-Neck Diamond Outer", "v", 6),
  collar("V03", "V-Neck End", "v", 7),
  collar("V04", "V-Neck Outer", "v", 8),
  collar("V05", "V-Neck Outer End", "v", 9),
  collar("V06", "V-Neck Stub", "v", 10),
  collar("C01", "Collar Retro", "retro", 11),
  collar("C02", "Collar Retro V-Line", "retro", 12),
  collar("C03", "Collar Retro End", "retro", 13),
  collar("C04", "Collar Retro Cross", "retro", 14),
  collar("C05", "Collar Retro No Insert", "retro", 15),
  collar("M01", "Mandarin Collar Button", "mandarin", 16),
  collar("M02", "Mandarin Collar Hidden Button", "mandarin", 17),
  collar("M03", "Mandarin Collar Zip", "mandarin", 18),
  collar("M04", "Collar Zip", "mandarin", 19, true),
];
