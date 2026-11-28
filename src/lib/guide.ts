/**
 * The Jersey Guide's data: size charts and collar types, copied from the owner's charts
 * (public/guide/size-charts/*.jpg). Every measurement is in inches, taken with the jersey laid flat.
 */

export type Cut = "short-sleeve" | "long-sleeve" | "muslimah";
export type Age = "adults" | "kids";
export type Unit = "in" | "cm";
export type Dimension = "chest" | "length" | "sleeve";
export type SizeRow = { size: string; chest: number; length: number; sleeve: number };

export const CUTS: { id: Cut; name: string }[] = [
  { id: "short-sleeve", name: "Short sleeve" },
  { id: "long-sleeve", name: "Long sleeve" },
  { id: "muslimah", name: "Muslimah" },
];

export const AGES: { id: Age; name: string }[] = [
  { id: "adults", name: "Adults" },
  { id: "kids", name: "Kids" },
];

/** The size picked when a chart first opens: the middle of the range. */
export const DEFAULT_SIZE: Record<Age, string> = { adults: "M", kids: "26" };

// [size, chest, length, sleeve]
type Row = [string, number, number, number];
const rows = (list: Row[]): SizeRow[] => list.map(([size, chest, length, sleeve]) => ({ size, chest, length, sleeve }));

export const SIZE_CHARTS: Record<Cut, Record<Age, SizeRow[]>> = {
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

/** The owner's chart image for one cut and age, offered as a download. */
export const chartImage = (cut: Cut, age: Age) => `/guide/size-charts/${cut}-${age}.jpg`;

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

export type Fabric = "eyelet" | "mini-eyelet" | "interlock" | "diamond" | "rjpk" | "ultron" | "jacquard";

/** Fabrics grouped by how they feel, like the collars by family (names in the dictionaries) */
export type FabricFamily = "mesh" | "smooth" | "textured";
export const FABRIC_FAMILIES: { id: FabricFamily }[] = [{ id: "mesh" }, { id: "smooth" }, { id: "textured" }];

/**
 * The fabrics, by their trade names (the same in every language; descriptions are in the
 * dictionaries). The photos are generated close-ups in one colour each, only to tell them apart:
 * sublimation prints onto white fabric, so any colour works on any fabric.
 * RJPK and Ultron are drawn and described from their usual meaning; the owner should confirm both.
 */
export const FABRICS: { id: Fabric; name: string; family: FabricFamily }[] = [
  { id: "eyelet", name: "Eyelet", family: "mesh" },
  { id: "mini-eyelet", name: "Mini Eyelet", family: "mesh" },
  { id: "interlock", name: "Interlock", family: "smooth" },
  { id: "ultron", name: "Ultron", family: "smooth" },
  { id: "diamond", name: "Diamond", family: "textured" },
  { id: "rjpk", name: "RJPK", family: "textured" },
  { id: "jacquard", name: "Jacquard", family: "textured" },
];

export const fabricImage = (fabric: Fabric) => `/guide/fabrics/${fabric}.webp`;

export type CollarFamily = "round" | "v" | "retro" | "mandarin";

export const COLLAR_FAMILIES: { id: CollarFamily; name: string }[] = [
  { id: "round", name: "Round neck" },
  { id: "v", name: "V-neck" },
  { id: "retro", name: "Retro collar" },
  { id: "mandarin", name: "Mandarin & collared" },
];

/** The code is what customers type on WhatsApp ("V03"). */
export type Collar = { code: string; name: string; family: CollarFamily; isNew?: boolean };

export const COLLARS: Collar[] = [
  { code: "R01", name: "Round Neck Zip", family: "round", isNew: true },
  { code: "R02", name: "Round Neck 2 Button", family: "round", isNew: true },
  { code: "R03", name: "Round Neck Stub", family: "round" },
  { code: "R04", name: "Round Neck Cross", family: "round", isNew: true },
  { code: "V01", name: "V-Neck Diamond", family: "v" },
  { code: "V02", name: "V-Neck Diamond Outer", family: "v" },
  { code: "V03", name: "V-Neck End", family: "v" },
  { code: "V04", name: "V-Neck Outer", family: "v" },
  { code: "V05", name: "V-Neck Outer End", family: "v" },
  { code: "V06", name: "V-Neck Stub", family: "v" },
  { code: "C01", name: "Collar Retro", family: "retro" },
  { code: "C02", name: "Collar Retro V-Line", family: "retro" },
  { code: "C03", name: "Collar Retro End", family: "retro" },
  { code: "C04", name: "Collar Retro Cross", family: "retro" },
  { code: "C05", name: "Collar Retro No Insert", family: "retro" },
  { code: "M01", name: "Mandarin Collar Button", family: "mandarin" },
  { code: "M02", name: "Mandarin Collar Hidden Button", family: "mandarin" },
  { code: "M03", name: "Mandarin Collar Zip", family: "mandarin" },
  { code: "M04", name: "Collar Zip", family: "mandarin", isNew: true },
];
