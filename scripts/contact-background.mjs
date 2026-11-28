// Builds the contact page's background (DESIGN.md, Revision 17) from the owner's image of a glassy
// blue swirl on white (public/assets/images/background.jpg, 735x553):
//   1. smooth out the JPEG's 8x8 compression blocks (a light blur at the original size)
//   2. enlarge it 4x with Lanczos resampling and sharpen the glass edges, so it stays crisp on
//      retina screens
//   3. make the white transparent and keep the colour (the inverse of laying colour on white), so
//      it sits on the page's own white without a visible rectangle and its edges fade cleanly
//   4. add a trace of grain (about ±2 levels) to the coloured parts only, which hides banding in
//      the large soft gradients; the near-white stays perfectly clean (no specks)
//
// Run from the project folder:  node scripts/contact-background.mjs ["public/assets/images/background.jpg"]
import sharp from "sharp";

const input = process.argv[2] ?? "public/assets/images/background.jpg";
const OUT = "public/assets/images/contact-background.webp";
const SCALE = 4;
const DEBLOCK = 0.75; // blur radius at the original size
const GRAIN = 2.2; // dither strength, in 0–255 levels
const FLOOR = 0.055; // this close to white counts as pure white (becomes fully transparent); just above the
// photo's background and its compression noise (245–247 of 255), so the background is fully clean

const { width } = await sharp(input).metadata();
const { data, info } = await sharp(input)
  .removeAlpha()
  .blur(DEBLOCK)
  .resize({ width: width * SCALE, kernel: "lanczos3" })
  .sharpen({ sigma: 1.4, m1: 0.5, m2: 1.4 })
  .raw()
  .toBuffer({ resolveWithObject: true });

let seed = 7;
const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const clamp = (v) => Math.min(255, Math.max(0, v));

const out = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
  const c = [data[i], data[i + 1], data[i + 2]];
  const reach = 1 - Math.min(...c) / 255; // how far this pixel is from white
  const alpha = Math.min(1, Math.max(0, (reach - FLOOR) / (1 - FLOOR)));
  // Grain fades in with the colour: none on the near-white, full strength from a quarter opacity up
  const amount = Math.min(1, Math.max(0, (alpha - 0.08) / 0.17));
  const grain = (random() + random() - 1) * GRAIN * amount;
  for (let ch = 0; ch < 3; ch++) out[j + ch] = alpha > 0 ? Math.round(clamp(255 - (255 - c[ch]) / alpha + grain)) : 255;
  out[j + 3] = Math.round(alpha * 255);
}

const result = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
  .webp({ quality: 92, alphaQuality: 95, effort: 6, smartSubsample: true })
  .toFile(OUT);
console.log(`${OUT} ${result.width}x${result.height}, ${Math.round(result.size / 1024)}KB`);
