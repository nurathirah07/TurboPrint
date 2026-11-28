# Prompt: build the Jersey Guide page (size charts + collar types)

Paste everything below the line into your coding assistant, from the project root (`C:\Website\turboprint`).

---

## Task

Add a new public page to the TurboPrint site: **Jersey Guide**, at `/guide`. It shows the jersey **size charts** (3 cuts × adults/kids) and the **collar types** customers can choose. Customers order on WhatsApp (there is no checkout), so the page's job is to help them pick a size and a collar and then message the shop.

Before you write code:

1. Read `AGENTS.md`. This is Next.js 16. Read the relevant guide in `node_modules/next/dist/docs/` before using any Next API.
2. Read `DESIGN.md` from the **top**. The newest revision wins where revisions conflict. The site is a **light** theme: off-white `bg`, ink-black `fg`, **one** cobalt blue (`primary`), Shock Surgent for display type, and Inter for everything else.
3. Read these files and copy their patterns. Don't invent new ones:
   - `src/app/(site)/contact/page.tsx`: page shell, `PageTransition`, container `mx-auto max-w-[1440px] px-5 md:px-8 xl:px-12`, `text-display enter-rise` heading
   - `src/components/site/SectionTitle.tsx`: section headings
   - `src/components/site/CatalogueBrowser.tsx`: chips and underlined series tabs, `aria-pressed` buttons, the sideways-scrolling row on phones
   - `src/components/site/OrderPanel.tsx`: pill chips, `btn btn-whatsapp`
   - `src/lib/utils.ts`: `whatsappLink`, `orderMessage`, `normalizePhone`
   - `src/app/globals.css`: tokens, `.text-display/.text-h1/.text-h2`, `.reveal`, `.reveal-wipe`, `.enter-rise`, easing variables

Use only theme tokens (`bg`, `surface`, `surface-2`, `line`, `line-strong`, `fg`, `fg-muted`, `fg-subtle`, `primary`, `primary-text`). No new hex values. If something truly needs a new value, add it to `@theme` in `globals.css` and say why.

## Source material

The owner's reference images are in `public/assets/images/size and collar neck/`. Use them **as references only**. Do **not** put them on the page as the main content:

- The 6 size chart JPEGs are social-media graphics. The numbers go into a real HTML table, and the JPEGs only become a "Save chart image" download.
- The 4 collar JPEGs are tiny (348–563 px wide, about 80 px per drawing). Their labels are baked in, in mixed styles, and `collar neck.jpeg` has large grey lettering from another brand behind the drawings. **Redraw every collar as a clean SVG** (see Collar types below).

Move the 6 chart JPEGs to `public/guide/size-charts/` with clean names: `short-sleeve-adults.jpg`, `short-sleeve-kids.jpg`, `long-sleeve-adults.jpg`, `long-sleeve-kids.jpg`, `muslimah-adults.jpg`, `muslimah-kids.jpg`. Leave the original folder as it is.

## Data: put it in `src/lib/guide.ts`

Create a typed data module. All values are in **inches**, copied exactly from the owner's charts. The source images misspell "Length" as "LENGHT". Use the correct spelling on the site.

```ts
export type Cut = "short-sleeve" | "long-sleeve" | "muslimah";
export type Age = "adults" | "kids";
export type SizeRow = { size: string; chest: number; length: number; sleeve: number };
```

**Short sleeve · Adults** (size: chest / length / sleeve)
XS 18/25/7 · S 19/26/7.5 · M 20/27/8 · L 21/28/8.5 · XL 22/29/9 · 2XL 23/30/9.5 · 3XL 24/31/10 · 4XL 25/32/10.5 · 5XL 26/33/11 · 6XL 27/34/11.5 · 7XL 28/35/12 · 8XL 29/36/12.5 · 9XL 30/37/13 · 10XL 31/38/13.5 · 11XL 32/39/14 · 12XL 33/40/14.5

**Short sleeve · Kids**
20 10/15/4 · 22 11/16/4 · 24 12/17/5 · 26 13/18/5 · 28 14/19/6 · 30 15/20/6 · 32 16/21/7 · 34 17/22/7

**Long sleeve · Adults**
XS 18/25/21 · S 19/26/21.5 · M 20/27/22 · L 21/28/22.5 · XL 22/29/23 · 2XL 23/30/23.5 · 3XL 24/31/24 · 4XL 25/32/24.5 · 5XL 26/33/25 · 6XL 27/34/25.5 · 7XL 28/35/26 · 8XL 29/36/26.5 · 9XL 30/37/27 · 10XL 31/38/27.5 · 11XL 32/39/28 · 12XL 33/40/28.5

**Long sleeve · Kids**
20 10/15/13 · 22 11/16/13.5 · 24 12/17/14 · 26 13/18/14.5 · 28 14/19/15 · 30 15/20/15.5 · 32 16/21/16 · 34 17/22/16.5

**Muslimah · Adults**
XS 18/33/21 · S 19/34/21.5 · M 20/35/22 · L 21/36/22.5 · XL 22/37/23 · 2XL 23/38/23.5 · 3XL 24/39/24 · 4XL 25/40/24.5 · 5XL 26/41/25 · 6XL 27/42/25.5 · 7XL 28/43/26 · 8XL 29/44/26.5 · 9XL 30/45/27 · 10XL 31/46/27.5 · 11XL 32/47/28 · 12XL 33/48/28.5

**Muslimah · Kids**
20 10/19/13 · 22 11/20/13.5 · 24 12/21/14 · 26 13/22/14.5 · 28 14/23/15 · 30 15/24/15.5 · 32 16/25/16 · 34 17/26/16.5

**Collars** (code · name · family · new?). The codes let customers say "V03" on WhatsApp.

| Code | Name | Family | New |
| --- | --- | --- | --- |
| R01 | Round Neck Zip | Round neck | yes |
| R02 | Round Neck 2 Button | Round neck | yes |
| R03 | Round Neck Stub | Round neck | |
| R04 | Round Neck Cross | Round neck | yes |
| V01 | V-Neck Diamond | V-neck | |
| V02 | V-Neck Diamond Outer | V-neck | |
| V03 | V-Neck End | V-neck | |
| V04 | V-Neck Outer | V-neck | |
| V05 | V-Neck Outer End | V-neck | |
| V06 | V-Neck Stub | V-neck | |
| M01 | Mandarin Collar Button | Mandarin & collared | |
| M02 | Mandarin Collar Hidden Button | Mandarin & collared | |
| M03 | Mandarin Collar Zip | Mandarin & collared | |
| M04 | Collar Zip | Mandarin & collared | yes |

## Page structure (top to bottom)

### 1. Page header (light, no dark hero)
- 12-column grid. Left, 7 cols: `h1` "Jersey Guide" in `text-display enter-rise`. Under it, one sentence in `text-lg text-fg-muted`, max 52ch: "Size charts for every cut and all 14 collar styles. Find your fit, note the collar code, then send it to us on WhatsApp."
- Right, 5 cols, aligned to the bottom of the heading: a small **index** of the two sections as full-width rows split by hairlines, like the category index in DESIGN.md. Each row is an anchor link: section name on the left, a count on the right in `text-fg-subtle tabular-nums` ("6 charts", "14 styles"), and an arrow that moves `translate-x-1` on hover. On phones the index sits under the sentence.
- No eyebrow labels, no stat cards, no background art.

### 2. Size charts (`id="sizes"`): the main tool
Use `SectionTitle` with title "Size charts" and intro "All measurements are taken with the jersey laid flat."

**Controls**, in one row on desktop and stacked on phones:
- **Cut**: Short sleeve · Long sleeve · Muslimah. Use the catalogue's chip style (filled `fg` when chosen) with `aria-pressed`.
- **Age**: Adults · Kids. Use the catalogue's quieter underlined tab style, so the two levels read as two.
- **Units**: `in` · `cm`, a small two-part toggle on the right. Inches is the default because the shop's charts use inches. Work out cm as inches × 2.54, rounded to the nearest whole number, with a one-line note under the table: "cm values are converted from inches and rounded."
- Keep the choice in the URL (`/guide?cut=long-sleeve&age=kids#sizes`) with `router.replace` and no scroll, so the shop can send a link to an exact chart on WhatsApp.

**Body**: 12-column grid. **Diagram on the left (5 cols, sticky at `top-24` on desktop), table on the right (7 cols).**

**The measurement diagram is the page's one signature detail.** Draw it as a hand-made inline SVG:
- A flat front view of the selected cut, as an outline only. Use 1.5px `fg` strokes, round joins, `vector-effect: non-scaling-stroke`, and no fills except `bg`.
  - Short sleeve: tee shape.
  - Long sleeve: the same body with full sleeves.
  - Muslimah: a longer tunic body with small side slits at the hem and full sleeves.
- Three dimension lines, each with end ticks and a label placed on the line:
  - **Chest**: horizontal, armpit to armpit
  - **Length**: vertical, from the high shoulder point beside the collar down to the hem
  - **Sleeve**: along the sleeve, from the shoulder seam to the cuff or hem
- By default the dimension lines are dashed `fg-subtle`. The **active** one turns solid `primary`. It becomes active when the visitor hovers or focuses that column header, or hovers a value in that column.
- The labels show the **selected size's** numbers in the display font, e.g. "20 in" on the chest line. Under the diagram, one line of body text: "Size M · chest 20 in flat, about 40 in around the body." (round chest = flat chest × 2).
- Switching cut cross-fades the outline (150ms opacity). Never morph or bounce.
- The SVG is `aria-hidden`. Everything it shows is also in the table and in the text line under it.

**The table**:
- A real `<table>` with a `<caption>` that says which chart it is ("Short sleeve, adults. Measurements in inches.") and `th scope`.
- Columns: **Size · Chest · Length · Sleeve**. Chest comes first because it is what people choose by.
- The numbers are Inter `tabular-nums`, right-aligned. Headers are Inter 600 `text-sm`. Rows are split by `line` hairlines. No zebra stripes, no card box around the table, no shadow.
- Each size cell holds a `button` with `aria-pressed`. Choosing a row selects that size: the row gets a `surface` background and a 2px `primary` bar on its left edge, and the diagram updates. Default selection: **M** for adults, **26** for kids.
- At 390px wide the 4 columns must fit with no sideways scroll.
- Under the table: a quiet link "Save this chart (JPG)" with a `download` attribute pointing at the matching file in `public/guide/size-charts/`. Team managers forward these in WhatsApp groups.

**How to measure**: a short block under the grid, 3 numbered steps (real steps, so numbers are fine), Inter body, max 60ch:
1. Lay a jersey that fits you well flat on a table.
2. Measure straight across from armpit to armpit. That's the chest.
3. Pick the size with the same chest or the next one up.

The owner must approve the wording of step 3 before launch. Mark it with a `TODO(owner)` comment.

### 3. Collar types (`id="collars"`)
Use `SectionTitle` with title "Collar types" and intro "Tell us the code when you order, for example V03."

- Group by family. On desktop each family is a row: the family name on the left in 3 cols (Inter 600, with the count in `fg-subtle`), and the tiles on the right in 9 cols. Families are split by a hairline. On phones the family name sits above its tiles.
- Tile grid: 2 per row on phones, 3 on tablets, 4 on desktop. Use the same gap as the product grid.
- Tile: a square with a `surface` background and the site's tile radius, with the collar SVG centred at about 60% of the tile. Under the tile, the name in Inter 600, then the code in `text-sm text-fg-subtle tabular-nums`. "New" collars get the **same badge as product cards** (top-left of the tile). Don't copy the slanted "NEW" tape from the source images.
- The tiles are **not clickable**, so give them no hover effect.

**Collar drawings**: create `src/components/site/collars.tsx` with one small component per collar, all on the same `viewBox` (e.g. `0 0 120 120`). Redraw each one by hand from the reference images. Don't auto-trace them.
- Use the same style as the diagram: `stroke="currentColor"`, 1.5px non-scaling stroke, round caps and joins, no fills, no shading.
- Show the outer collar edge, the inner band line, the placket where there is one, zips as a single line with a small pull tab, and buttons as small circles.
- Put them side by side with the references and check that each family looks the same as the original and that you can tell each collar from its neighbours.

### 4. Closing band
- A hairline on top, then a 7/5 split. Left: `text-h2` "Not sure about a size?" with one line under it: "Send us your measurements and we'll tell you which size to pick." Right: a `btn btn-whatsapp` "Ask on WhatsApp".
- Its pre-filled message mentions the chart they were looking at, built with the existing helpers: "Assalamualaikum & Hi TurboPrint! I have a question about sizes (Long sleeve, Kids)."
- Hide the button if no WhatsApp number is set, the same way the other pages do.
- Don't reuse the "Ready to order?" stamp headline. DESIGN.md keeps that for one place only.

## Wiring

- **Route:** `src/app/(site)/guide/page.tsx`. A server component wrapped in `PageTransition`. The interactive part is one client component, e.g. `src/components/site/SizeGuide.tsx`. Metadata: title "Jersey Guide: sizes & collars", with a one-line description.
- **Navbar** (`src/components/site/Navbar.tsx`): add `{ href: "/guide", label: "Guide" }` to `LINKS` between Catalogue and About. Don't add it to `HERO_PAGES`.
- **Footer** (`src/components/site/Footer.tsx`): add "Guide" to the Explore list after Catalogue.
- **Product page** (`src/components/site/OrderPanel.tsx`): on the same line as the "Sizes · pick all you need" legend, right-aligned, add a quiet link "Size chart" to `/guide#sizes` (`text-sm`, underline on hover, `primary-text` on hover).
- **DESIGN.md**: add **Revision 12** at the top describing the Guide page. Say that technical **line diagrams** (the measurement diagram and the collar drawings) are allowed there and don't break Revision 2's "no jersey pictures or drawings" rule, because they are diagrams, not product art.

## Motion

- Use what's already there: `reveal-wipe` on section titles, `reveal` on blocks as they scroll in, and `enter-rise` on the h1.
- Colour and border changes take 150ms, the outline cross-fade takes 150–200ms, and easing uses the existing `--ease-enter` / `--ease-snap`.
- Animate only `opacity` and `transform`. Never use `transition-all`.
- Under `prefers-reduced-motion`, everything switches instantly.

## It must not look generated: hard rules

- One accent. Cobalt shows up only on the active dimension line, the selected row bar, and links on hover. Everything else is ink, white and grey.
- No gradient text, glow, glassmorphism, blobs, or stock 3D jersey renders on the page.
- Nothing centred by default. Headings and blocks are left-aligned.
- No three identical feature cards, no icon-in-a-circle tiles, no emoji.
- No eyebrow labels above headings. No "01 / 02" numbering on things that aren't steps.
- Copy is plain and specific. Never "Unlock", "Elevate", "Seamless" or "Perfect fit guaranteed". Don't add claims the owner hasn't made.
- Square-ish shapes and hairlines do the structure, not boxes and shadows.

## Done means

- `npm run lint` and `npm run build` pass.
- Check each table against its JPEG at the first, middle and last row for all 6 charts.
- Check at **390px** and **1440px** wide: the table needs no sideways scroll on a phone, the diagram stays in view beside the table on desktop, and nothing overlaps the sticky header.
- Keyboard: Tab reaches cut, age, units, every size button and both index links. Focus rings are visible. `aria-pressed` states are correct.
- Changing the cut, age or units updates the URL. Opening that URL restores the same chart.
- The navbar, footer and product page links all reach the right section.
- Report what you built, with screenshots at both widths, and anything you couldn't check.

## Later (not in this task)

Admin editing: Supabase tables `size_charts` and `collars` plus Admin pages, like Photos and FAQs. The page keeps the values in `src/lib/guide.ts` as its fallback until the migration has been run, the same way Settings uses `DEFAULT_SETTINGS`.
