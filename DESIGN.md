# TurboPrint — DESIGN.md

## Revision 27 (2026-12-23): prices on the Jersey Guide, and the guide edited in Admin.

The owner sent their price poster and asked for it on the Jersey Guide, for an Admin section to change what the guide shows, and for the parts of Admin that are no longer needed to go. Their answers: all four parts editable (price list, fabrics, size charts, collar types); the price list first, in the site's own style; take out the message screenshots; add Lycra and keep Ultron and Jacquard, priced on WhatsApp.

- **The price list** (`#prices`) is the guide's first section and the first line of "On this page" ("Prices: From RM19", the lowest price per piece).
  - On the pale silver-blue (`.flow-tint`). The sections then alternate: prices tinted, sizes white, fabrics white, collars tinted. Without a price list, fabrics take the tint as before.
  - **Quantity steps** are a real table (quantity, then price per piece). Each step runs up to the next step's quantity minus one; the last is "500+ pcs / 500 helai ke atas" (`tierRanges`). Prices are in the display face in the brand blue, like the measuring steps' numbers.
  - Beside it: **add-ons** (Collar +RM5, Long sleeve +RM3, Muslimah +RM9) and **fabric prices** in three rows: Included, Upgrades (with +RM), Price on WhatsApp. These come from each fabric's own price, so the price list and the fabric cards can't disagree.
  - Under both: the owner's line in bold ("In a hurry? Ask us on WhatsApp – urgent orders can be ready in 1 day." / "Perlu cepat? Tanya kami di WhatsApp – order urgent boleh siap dalam 1 hari."; it first read "ready in as little as 1 day", which the owner found confusing, so it was changed on 2026-12-24 by `supabase/migrations/2026-12-24-price-note-wording.sql`) and "Get a quote on WhatsApp". The message is the owner's Malay template, opening "Saya nak dapatkan sebut harga baju jersi."
  - The poster's yellow-and-blue look stayed on the poster, as the owner chose; the numbers are the poster's.
- **Fabrics** carry their price as a chip on the photo (Included, +RM13, Price on WhatsApp), where the collars carry "New". **Lycra** is new (Smooth, +RM13), with its own generated close-up in purple (`public/guide/fabrics/lycra.webp`, made with Gemini to match the other seven). A fabric added later without a photo shows its name on the tile, so the grid keeps its rhythm. Groups with nothing showing are left out.
- **Collar types** show an uploaded picture if there is one, else the line drawing for the code (`hasCollarArt`), else the code itself.
- **Size charts** come from the database. "Save this chart" (no longer "(JPG)") offers an uploaded picture, or the original only while the numbers still match it (`sameAsOriginal`). A chart with new numbers and no picture offers no download, so a visitor never saves a picture that disagrees with the table. Uploaded pictures open in a new tab, because browsers won't save files from another site.
- **Data:** `supabase/migrations/2026-12-23-jersey-guide.sql` adds `price_tiers`, `price_addons`, `fabrics`, `collars`, `size_charts` and three `settings` columns (`price_list_on`, `price_note`, `price_note_ms`), and fills them with the poster and the built-in guide. Anyone can read; admins write (RLS with `is_admin()`).
  - `getGuide()` (`lib/data.ts`) reads it all. Until the migration has run, each part falls back to the built-in copy in `lib/guide.ts`, so the page never breaks.
- **Admin > Jersey Guide** (`/admin/guide`), with four tabs in the page's order:
  - **Prices:** show or hide the list; quantity steps (with a live "Shows as 1–4 pcs"); add-ons in English and Malay, in order; the line under it in both languages. Saving adds the new rows before removing the old ones, so a failed save never empties the price list.
  - **Size charts:** pick the cut and age, then edit sizes and inches (add, move, remove rows); upload a picture to download; "Reset to original".
  - **Fabrics and Collar types:** add, edit, hide and delete like FAQs. Each has its group, order, "Show on website" and one photo. Fabrics also have a description in both languages and a price (included, upgrade +RM, or on WhatsApp). Collars have a code (unique, which customers type on WhatsApp) and a "New" badge.
  - Photos upload straight to storage under `guide/`. A replaced or removed photo is deleted once the form is saved.
  - Until the migration has run, every tab says what to run instead of showing forms that can't save.
- **Taken out:** the message screenshots under the feedback wheel (Admin > Photos > Customer feedback and `FeedbackCarousel`). Feedback is the customers' own words since Revision 18, and no screenshots had been added. Admin > Photos is now **Team photos**.
- **Checked** in a browser on the built-in data: 44 of 44 across English and Malay at 1440px and 390px. That covers the order of the sections, the six steps, add-ons, fabric prices, the note, the WhatsApp template, the eight price chips, no sideways scroll, axe (WCAG 2.2 A/AA) clean and no page errors. Type check and lint are clean. Admin couldn't be tried in a browser without a test admin account.

## Revision 26 (2026-11-29): previous and next on a design's page.

The owner asked for arrows to the previous and next design, "so that the user no need to go back manually", and asked that they be genuinely helpful.

- **Where:** a compact `‹ 12 / 140 ›` on the right of the row above the design's name, opposite its series (and badge).
  - On desktop that column is sticky, so the arrows stay in reach while the photos scroll by.
  - On phones they sit just under the photo, still on the first screen (390 × 844: 539px down).
  - They are kept off the photo itself: arrows there would read as "next photo".
- **Which list:** the one the visitor was browsing (`src/lib/catalogue.ts`, `designsInView`, the same rule the catalogue filters with), so "next" is the next card they saw.
  - Catalogue cards carry it in their address (`?from=<category slug | all>&q=<search>`, `viewQuery`).
  - Arriving any other way (the home page, a shared link, a search engine), or if the design isn't in that list, it steps through the design's own series, and the address stays clean.
  - Canonical addresses ignore these extras.
- **The arrows** follow the icon-button rules:
  - They are square 44px circles, like the home row's. Each one's accessible name is "Next design: <name>", with `aria-keyshortcuts`.
  - Hovering one, or reaching it with the keyboard, shows where it goes: the photo, "Next design →" (with its key), the name and "in <list>". Touch screens skip the preview: a tap goes straight there.
  - At the first or last design the arrow is faint and does nothing; the counter says where you are. Screen readers hear "Design 12 of 140 in Sport Series".
- **Keys:** ← and → step, except while typing, with a modifier key, or with a photo full screen (there they browse photos).
  - It is one listener for the whole visit, not one per page. While the next design slides in, React holds back the new page's effects, so a per-page listener was missing exactly when quick presses arrive.
- **Quick presses aren't lost.** A step pressed while the last is still on its way (loading or sliding in) waits its turn, then steps from the design that has arrived. Before this, the browser dropped presses made in the first ~0.7 s, so → → → moved once.
- **Speed and motion:** both neighbours are fetched about 0.6s after the page settles, so a step is near-instant. Previous slides the page right and next slides it left (`transitionTypes`, whatever the menu order says).
- **History:** a step replaces the page in the browser's history. Back returns to the catalogue instead of walking through every design seen, and Previous is there for going back a design.
  - The catalogue then brings the design the visitor ended on into view, loading more cards if it's further down (`turboprint:last-design` in sessionStorage).
  - For that, the catalogue turns off the browser's own scroll restoring while it is open (`history.scrollRestoration = "manual"`): the browser was gliding the page back over the card, and the catalogue already restores its own place. Other pages keep the browser's restoring.
- **Words**, in English and Malay: "Previous design / Rekaan sebelumnya", "Next design / Rekaan seterusnya", "Design 12 of 140 in … / Rekaan 12 daripada 140 dalam …", and the lists "all designs / semua rekaan", "results for “…” / hasil carian “…”".
- **Back to your place, fixed for vinext (the live site's build).** Testing on vinext found that the catalogue's own return-to-place (Revision 16) never ran there. vinext's scroll memory was covering for it, gliding back over about a second.
  - **The note came too late:** vinext draws the page inside its own popstate handler, registered before ours, so "coming back" was noted only after the catalogue had looked for it. `lib/flow.ts` now also notes it from the Navigation API's `navigate` event (`navigationType === "traverse"`), which fires before any popstate handler; browsers without it keep the popstate listener.
  - **The place was saved as 0:** vinext scrolled the new page to the top before the catalogue closed. The catalogue now records scroll only while the address is still `/catalogue`.
  - **The browser and router undid the card:** after bringing the last design's card into view, the catalogue checks again once scrolling settles (for 1.5s, unless the visitor scrolls). This covers the browser's or the router's own restoring.
  - `<html data-scroll-behavior="smooth">` (Next 16 and vinext): the CSS's smooth scrolling stays for jumps within a page, and changing page no longer glides.
- **Checked** in a browser, 25 of 25 on both Next.js and vinext:
  - Cards carry their list. The arrows show the right place and names, and the preview appears on hover and on keyboard focus.
  - Next, previous, → × 8 (past the 24 designs the catalogue had loaded) and ← all work. Three quick → presses step three designs, and two quick clicks step two.
  - The keys are left alone in the quantity box and with a photo full screen.
  - History doesn't pile up, and Back lands on the catalogue with the last design on screen.
  - Search results step only through the results ("1 / 27"). Arriving directly steps through the series (197 Sport Series designs).
  - No WCAG A/AA problems (axe). On the phone the arrows are on the first screen, a tap works, and nothing scrolls sideways. Malay labels are correct.
  - Also still passing: page flow 15 of 15 (return to place by breadcrumb and by Back), state machines 33 of 33, and the public suite 181 of 181.
  - Under vinext, a double click arriving while the next design loads finds the loading skeleton (no arrow to press).
- **Open, found while testing (not from this change):** on vinext, the slides between pages (`transitionTypes`, Revision 16) don't run. Five page-flow checks see no transition at all. Next.js plays them. The live site therefore changes pages without the slide until vinext supports React's view transitions.

## Revision 25 (2026-11-28): the rest of the testing round's problems fixed. Extends Revision 24.

The owner asked to "fix all the problems". This is everything Revision 24 left open, except Admin's end-to-end test, which still needs the owner's test admin account.

- **Fonts:**
  - The four display fonts load as WOFF2 copies of the owner's files: 342 KiB became 90 KiB (Haunted Varsity 205 → 30 KiB). The original .otf/.ttf files stay beside them, with Purgatory's licence text. The licences are still personal-use only: buy commercial ones before launch.
  - Vorcas (the home strip) and Haunted Varsity (the "Ready to order" stamp) are no longer fetched ahead of the hero (`preload: false`); both appear far down the home page.
- **Empty categories:** a category or series with no designs showing ("Others 0") is no longer offered.
  - Affected places: the catalogue's chips and series tabs, the footer and About's "What we make".
  - A category opened by its link still shows its chip, so the visitor sees where they are.
  - Once a design is added, the category appears by itself (`getStockedCategories` in `lib/data.ts`, which counts sub-categories' designs too).
- **Search engines:**
  - **Canonical addresses:** every page names its one address. A catalogue category keeps `?category=`; searches, paging and the guide's size settings don't count.
  - **The business for local results:** the home page describes it as schema.org LocalBusiness JSON-LD. That covers the name, description, WhatsApp number, the address in parts (`POSTAL_ADDRESS` in `lib/business.ts`), the map and Facebook. It is escaped so text from Admin can't close the script tag.
- **Security:** a Content-Security-Policy on every page (`next.config.ts`).
  - Everything loads from the site itself, plus `https://*.supabase.co`, where Admin uploads and shows photos.
  - Inline scripts and styles are allowed (Next.js bootstrap). Development also allows `unsafe-eval` and the live-reload socket.
  - No frames from other sites; no plugins; forms post only to the site.
  - Checked: nothing blocked on any public page, or on the Admin sign-in page, on phone and desktop, dev and production.
  - **Any new outside service (analytics, maps embed, fonts from a CDN) must be added to the policy.**
- **Results** on the production build:
  - Public suite 181 of 181, state machines 33 of 33, page flow 15 of 15, no page errors.
  - Lighthouse: accessibility and SEO 100 everywhere; desktop speed 94–100.
  - On a slow phone the main content shows sooner: home 7.5 → 5.3 s, catalogue 5.4 → 4.0 s, contact 3.2 → 2.6 s. Phone speed scores swing widely between runs on this PC (the CPU-bound measures doubled on pages with no related change), so compare them over several runs.
- **Left as is, on purpose:** visitors' pages can't use the browser's instant Back/Forward cache. Each page is made for the visitor's language, so the server marks it `no-store`.

## Revision 24 (2026-11-28): whole-system testing, and the fixes it led to. Nothing visitors see changed, except a skip link for keyboards.

The owner asked for functional, acceptance and all other testing of the whole system, with improvements where needed. Clear defects were fixed directly. Anything that would change the look was brought to the owner first (the hero pictures' quality, the tablet header).

- **Tested** in a browser (desktop, 768 and 360–1920 widths, phone), on the dev server and on a production build. The public site passed 180 of 181 checks at first; the one failure was the tablet header, below. After the owner's two decisions it passes 181 of 181, and the state machines 33 of 33. The checks were:
  - page health on every page, in both languages;
  - every internal link, plus the external sites answering;
  - the language switch on desktop and phone;
  - catalogue filters, series, search, no results and "Show all";
  - product quantity, the order message, the size chart and the full-screen photo;
  - the Jersey Guide's cut and unit switches and its JPG download;
  - FAQs, the keyboard, an axe-core WCAG 2.2 A/AA scan on desktop and phone, and SEO;
  - security: Admin closed to signed-out visitors; no secrets in the browser's scripts; the database refusing visitors' writes, upload and reading hidden rows; code typed into search never running.
  - Lighthouse on six pages, phone and desktop.
- **Fixed:**
  - **Skip link:** "Skip to main content" ("Langkau ke kandungan utama") is the first Tab stop on every public page (`.skip-link`, `main#main`; WCAG 2.4.1). It is out of sight until a keyboard reaches it.
  - **Label in name** (WCAG 2.5.3):
    - The EN/BM buttons are read "EN, English" and "BM, Bahasa Melayu".
    - The home row's tiles take their name from what they show; the "Show …" label is gone.
  - **Contrast:** the catalogue chips' counts went from 60% to 80% strength (3.0:1 → 4.9:1).
  - **Headings:** the catalogue's design names are `h2` under the page's `h1` (`ProductGrid heading={2}`). "You may also like" keeps `h3`.
  - **Search engines:**
    - `robots.txt` (Admin disallowed) and `sitemap.xml` (the pages plus every design showing). Before, both addresses returned the not-found page.
    - `metadataBase` comes from `src/lib/site.ts` (`NEXT_PUBLIC_SITE_URL`, else Vercel's production address, else localhost). **Set `NEXT_PUBLIC_SITE_URL` when the domain is decided.**
  - **Link previews** (WhatsApp, Facebook):
    - Every page has Open Graph tags and a large X/Twitter card.
    - A design's link shows its own photo and description (the owner's, or "<name>, a custom sublimation jersey design by TurboPrint…").
    - Other pages show `public/og-default.jpg`: the home hero at 1200 × 630, without buttons.
  - **Security headers** (`next.config.ts`): X-Frame-Options SAMEORIGIN, nosniff, strict-origin-when-cross-origin referrer, and a Permissions-Policy turning off camera, microphone, location and topics. The "X-Powered-By: Next.js" header is gone.
  - **Speed:**
    - The catalogue's first row of designs loads at once, the first at high priority; before, they loaded lazily, though they're the first thing seen.
    - The hero's light streaks are fetched first (`fetchPriority="high"`, which the Next 16 docs prefer to `preload`).
    - The tab icon went from 512 px / 291 KiB, the home page's largest download, to 96 px / 15 KiB. The original is kept outside the project.
- **Results:**
  - **Lighthouse:** accessibility and SEO 100 on every page, phone and desktop. Desktop speed 97–100. Phone speed 52–96, with the home page lowest: on a slow phone connection its pictures take about 7.5 s.
- **The owner's two decisions:**
  - **Tablet header:** at 768px the header's links, language switch and Order button stuck out about 177px, so tablets scrolled sideways. The full header now starts at 1024px (`lg`). Below that, tablets get the same menu button and full-screen menu as phones (with 2rem side padding from 768px). Checked at 768, 900, 1023, 1024 and 1280: 18 of 18, including the menu's links, language switch and closing on navigation.
  - **Hero pictures' quality:** the three garments are now quality 75, not 90. That is about 40% lighter (the batik at 1920px: 344 → 197 KiB), with no visible difference at their 60% strength. The light streaks stay at 90.
- **Open:**
  - **Fonts:** two display fonts are uncompressed .otf/.ttf; WOFF2 would be lighter. They are not converted while their licences are unresolved.
  - **Admin's end-to-end test** waits for the owner's temporary test admin account.

## Revision 23 (2026-11-28): stronger scroll motion and a camera push on the home hero. Overrides Revisions 21–22's distances and ranges.

The owner found Revisions 21–22 too subtle: "it doesn't really show so much difference". They were right. The movements were short (24–48px) and finished in the bottom strip of the screen, within the first 60–150px of scrolling, before the eye got there. They chose "bigger, longer moves" and a "hero camera push". They did not choose words moving behind sections or smooth mouse-wheel scrolling.

- **Longer:** motion now lasts until the content's top reaches the middle of the screen (`cover 0 → cover 50vh`), so it is seen happening.
  - Steps: `cover 5vh·i → cover 45vh + 5vh·i`.
  - Headings: `cover 0 → cover 45vh`.
  - The wheel: `cover 0 → cover 55vh`.
- **Bigger:**
  - Blocks rise 6rem from 94% size and grow into place, fading in over the first 55% of the move (`reveal-rise`).
  - Headings slide in 4rem from the left as they print in.
  - The designs row glides in from `min(14rem, 35vw)` to the right.
  - The wheel's cards swing up from 9°.
  - All of these are eased: quick at first, settling softly (`cubic-bezier(0.25, 0.6, 0.3, 1)`).
- **Grids** (catalogue, related designs, fabrics, collars) run on two tracks:
  - The fade is over by the time half of a tile is on screen (`entry 10%·col → entry 50%`), so nothing being looked at stays faded.
  - The rise (4rem from 95%) carries on to near the middle of the screen (`cover 3vh·col → cover 40vh + 3vh·col`).
- **Home hero, a camera push** (on the page scroll):
  - The headline shrinks back to 86%, drifts up 2rem and is gone by 70% of 60vh.
  - The designs come towards you to 118%, soften to a 4px blur and fade to 55% over the first screen.
  - The light streaks grow to 106%, slower, for depth.
  - It uses only `scale`, `translate` and `filter`, so it adds to the mouse drift's `transform` and the wide screens' centring `translate`.
- **About's title:** the lighter version. It shrinks to 92% towards its left edge, drifts up and fades over 65vh.
- **Exception:** the Jersey Guide's size chart can be on the first screen as the page opens, so it keeps the short, quick reveal (`.reveal-quick`) and never waits half-faded for a scroll.
- **Unchanged:** reduced motion still means no motion and everything shown; browsers without scroll timelines still show the page still; no script.
- **Checked** in a browser:
  - Home, 24 of 24: the camera push (headline shrinking, designs at 1 < scale < 1.18 with blur), the glide, the wheel's swing, the FAQs in turn, no sideways scroll, reduced motion.
  - Other pages, 43 of 43: About's title shrinking and fading; the cards, rows and steps in order; catalogue rows rising left to right and fully shown at half visible on desktop, tablet and phone; the size chart not left half-faded on opening; reduced motion on all four pages.
  - Also still passing: the wheel (33 of 33) and page-to-page flow (15 of 15, no page errors).
  - The state checks were 32 of 33. The catalogue auto-paging check is timing-sensitive: its jump to the very bottom overshoots the "Show more" point, the same as before these revisions.
  - Testing tip: scroll timelines go by an element's layout box. Find positions with `offsetTop` and `offsetHeight`, not `getBoundingClientRect`, which now includes the element's own rise and scale.

## Revision 22 (2026-11-28): the scroll flow on the other pages. Extends Revision 21 to About, Guide, Catalogue and product pages.

The owner approved Revision 21's style for the rest of the site: sections blend, content moves with the scroll, smooth and calm. Contact stays as it was: it fits in about one screen, and motion would only delay the WhatsApp button and the address.

- **About** (dark, on the fixed satin):
  - No lines between sections; gaps of 88 + 88px on desktop and 64 + 64 on phones. The closing call to action keeps its large bottom space before the footer.
  - "About us" drifts up and fades as you leave it (`.leave-on-scroll`, the same as the home hero's words).
  - The three feature cards arrive one after another (`.reveal-step` on the cards themselves: they blur the satin, and a fading parent would switch that blur off until the fade ended).
  - The "What we make" rows rise one by one.
  - The five "How it works" steps arrive left to right on wide screens. Their delay (`lg:[--i:n]`) applies only there; on phones they're stacked, so their places on the page already space them out.
- **Guide:**
  - No lines between Size charts, Fabrics, Collar types and "Not sure about a size?". The lines between groups (Mesh, Smooth…, Round neck, V-neck…) stay.
  - Fabrics sits on the pale silver-blue (`.flow-tint`), giving the long white page a rhythm.
  - In each group the name rises, then its swatches or collar tiles arrive left to right (`.stagger-grid`).
- **Catalogue and "You may also like":**
  - The product grid is a `.stagger-grid`: each card rises as it comes up the screen, a row arriving left to right. Each card's column (`--i`) comes from CSS `nth-child` for 2, 3 and 4 columns (as the grid has at 0, 640 and 1024px).
  - Every card is fully shown once half of it is on screen (`entry 8%·col` to `entry 44% + 2%·col`), so nothing being looked at stays faded.
  - The filter bar, paging, back-to-your-place and the photo's morph into the product page are untouched.
- **Product pages:**
  - No line above "You may also like" (144px of space on desktop instead); the related designs arrive in turn.
  - The photo and order panel never move.
- As before, it all follows the scroll position, uses no script, and is off with reduced motion: everything is shown at once.
- **Checked** in a browser, 41 of 41 on desktop, phone and tablet (768):
  - There are no lines between sections.
  - On About: "About us" fades out; the cards, rows and five steps arrive in order, then are all fully shown.
  - On Guide: Fabrics is tinted, the group lines stay, and the collars arrive left to right.
  - Catalogue cards know their column at each width (0–3, 0–2, 0–1), a row rises left to right, and a card is fully shown at half visible.
  - On product pages the related designs arrive in turn and the top of the page is still.
  - Reduced motion hides nothing on all four pages, and nothing scrolls sideways.
  - Also still passing: page-to-page flow (15 of 15), state machines (33 of 33) and the home flow (24 of 24).
- **Not from this change:** at 768px the header's language switch and Order button stick out about 177px past the right edge on every page, so tablets can scroll sideways. This is the known tablet header overflow, still open.

## Revision 21 (2026-11-28): the home page flows as you scroll. Overrides earlier home section spacing and the lines between sections.

The owner asked for the website to flow when scrolling down, with smooth transitions. They chose "sections blend" and "content moves with the scroll", on the home page first, smooth and calm (not smoother mouse-wheel scrolling, not pinned scenes). Before, the four white sections (designs, feedback, FAQs, ready to order) each started with a grey hairline and the same layout, so they read as stacked blocks, and the hero simply slid away.

- **Sections blend:**
  - No lines between the white sections.
  - The gaps between them are shorter, 88 + 88px on desktop (was 128 + 128) and 64 + 64 on phones (was 80 + 80). The end of one section is still in view as the next arrives.
  - Customer feedback sits on a pale silver-blue (`#eff2f7`, `.flow-tint`). It eases in over 10rem above the section and out over 10rem below it, so the page cools and warms again with no edge. The muted text on it is about 7.5:1.
  - This is not motion, so every browser shows it.
- **Moves with the scroll** (scroll-linked, so it goes only as far and as fast as the visitor scrolls and plays backwards on the way up):
  - **Hero:** its words drift up 3rem and fade between 4% and 72% of a screen's scroll (`hero-leave`, on the root scroll). The designs behind settle back to 96% and 70% opacity over the first screen (`hero-settle`, using `scale` so it adds to the mouse parallax's `transform` and the wide screens' centring `translate`).
  - **Promises:** they arrive one after another (`.reveal-step`, `--i`: each over 18% of the scroll, 3% later than the one before).
  - **Designs row:** glides in from 3rem to the right as it fades in (`.reveal-glide`, from entering to 30% across the screen), the way it drifts. Its section clips sideways (`overflow-x: clip`), so the page never scrolls sideways; the close-up is in a portal, so the move never displaces it.
  - **Feedback wheel:** rises as before (`.reveal`), and its cards turn up into place from 4°, round the wheel's centre, the way the wheel turns (`.wheel-ring` on the `--wheel` view timeline of `.wheel`). The ring is exactly the stage's box (`position: absolute; inset: 0`), so the cards sit where they did. Its timeline is the outer `.wheel`'s because the stage clips, and a `view()` inside it would measure against the stage.
  - **FAQs:** each question rises on its own, one after another (`.reveal-step` in `FaqList`), not as one block.
  - **Ready to order:** the stamp prints in as before; the buttons rise after it (`.reveal-step`, `--i: 2`).
- **Kept:** headings print in (`.reveal-wipe`), the hero → About → mist handover, the strip, the footer fade, page-to-page slides, and how the wheel and the designs row behave.
- **Where it plays:** browsers with scroll timelines (Chrome, Edge, Safari 26+). Elsewhere the page shows still, as before. With reduced motion nothing moves and nothing waits to be revealed. No script was added.
- **Checked** in a browser, 24 of 24 on desktop (1440) and phone (390):
  - The hero fades and drifts up (opacity 0.5 at 38% of a screen), is gone by 90%, and is whole again back at the top.
  - The designs behind settle back.
  - The row glides in (33px at 31%), then sits still.
  - The wheel turns up (about 3° partway), and its ring matches the stage exactly.
  - The FAQs arrive one after another.
  - There are no section lines, the tint is present, and the page never scrolls sideways at any point down.
  - With reduced motion everything is still and shown.
  - Also still passing: the wheel, 33 of 33, and the state machines, 33 of 33.

## Revision 20 (2026-11-26): the feedback wheel turns without stopping, and a hand on it holds it. Overrides Revision 19's motion, play button and logo card.

The owner asked to remove the logo card and the pause button: the wheel should keep moving, and stop when a visitor hovers over it (or taps it on a phone).

- **Cards:** customers' words, "TURBO / PRINT" and "Your team next?" only; no logo card at all. With today's two customers the wheel holds four different cards. Desktop shows five at once, so the card at the far left and the far right is the same one. Phones show three, so they never repeat. Adding a third customer makes five different cards and ends the repeat on desktop.
- **Moving by itself:** a slow, steady turn, 0.15 cards a second (a new card faces up about every 7 seconds), never resting. It waits while off screen, as before. The play button and its ring are gone; the hub carries only Previous and Next.
- **A hand on it holds it:** the mouse anywhere over the wheel, keyboard focus inside it, or on a phone a tap or a drag on it (a card or an arrow). Held, it is caught: it eases to a stop with the nearest card upright, carrying its speed into the catch so there's no jolt (about 0.65 to 0.9s). The visitor can then drag, flick, swipe, click a side card or use the arrows, as in Revision 19, and it stays where they leave it while held.
- **Letting go:** once every hand has gone, it picks up speed again softly (about 0.6s), from the card they left it on. That happens when the mouse leaves the wheel, focus leaves it, or on a phone when they tap elsewhere on the page or the wheel scrolls out of sight. A vertical page scroll that starts on the wheel doesn't count as a tap.
- **Reduced motion:** it never turns by itself; the arrows and drags still move it, instantly.
- **No pause button:** the owner's choice. Hover, tap and keyboard focus stop it wherever the visitor is reading it, and reduced-motion settings keep it still. Strict accessibility guidance (WCAG 2.2.2, the ARIA carousel pattern) asks for a visible pause control on anything that moves by itself for more than five seconds. Add one back if the site has to meet that formally.
- **Screen readers:** unchanged from Revision 19. Cards aren't announced while it turns by itself; once a hand holds it, each card that comes up is.
- **States** (`lib/machines.ts`, wheel): hands `hover · focus · touch` (events hold, let go, away); play `auto · held`; motion `turning · settling · dragging · held · still`. On the page: `[data-feedback][data-play=auto|held][data-motion][data-active]`, cards `[data-card=quote|words|invite][data-current]`.
- **Checked** in a browser, 33 of 33:
  - It turns continuously, never resting.
  - Hover catches it exactly on a card and holds it; leaving lets it pick up softly and a new card comes up within 7s.
  - A side card lifts under the mouse, a click brings it up, and the arrows move one card each way while it stays held. A drag lands exactly on a card, and a trackpad swipe turns it.
  - Keyboard focus holds it, the arrow keys step, and focus leaving releases it.
  - On a phone, a tap holds it on the nearest card, a tap elsewhere releases it, a tap on a side card brings that card up, a swipe holds it, and scrolling away and back releases it.
  - Malay labels are correct, there is no sideways scroll, and with reduced motion it stays still.
  - It still waits off screen.

## Revision 19 (2026-11-26): customer feedback on a turning wheel of cards. Overrides Revision 18's home layout and its photos.

The owner asked for no photos in feedback and for the words on quote cards like their reference animation (`public/assets/animations/ORBIT-5-01-LITE.gif`: portrait cards fanned round a large hub that swings, one with big type scrolling inside it), moving by itself unless the visitor navigates. Still real feedback only (Revision 18): the two live entries are the owner's.

- **The wheel** (`FeedbackWheel`, full width under the section heading): portrait cards stand on a large circle whose centre is below the section. The card facing up is upright; the others tilt away and sink (about 17° apart on desktop, 20.5° on phones, so neighbours sit about 1.5rem apart halfway up), their feet tucked 1rem under a satin hub (the same circle a little larger, lit from above, its rim casting a soft shadow on the cards). The sides fade into the page, and so does the hub at the bottom. Cards: 256 × 384 on phones, 272 × 400 from 640px, 300 × 420 from 1024px, 320 × 448 from 1536px; all geometry is CSS variables on `.wheel`, and the motion loop only writes each card's `--off` (cards from the one facing up).
- **The cards** (white, ink and silver take turns for customers; nothing is invented):
  - **A customer's words:** a small stencil quote mark, then their words, set by length. Up to 40 characters at 38px on desktop (32px on phones), like a poster; up to 90 at 26px; up to 160 at 19px; up to 240 at 15px. Then a short rule, their name and their team line.
  - **"TURBO / PRINT"** after the first customer: the brand name stacked in the stencil face, every other word outlined like a jersey number, scrolling up for ever (the reference's type card). It is sized so the longest word fills the card's width.
  - **"Your team next?" ("Pasukan anda pula?")**, cobalt with a stitched edge, after the third customer (or the last, with fewer): one line and a white "Chat on WhatsApp" button with the owner's message. Its heading never outgrows the card (sized by its longest word).
  - **The logo artwork**, only when there would be fewer than five different cards. With fewer, one card would face up twice at once; that is the case with today's two customers.
  - The set is repeated round the wheel until there are at least ten cards.
- **Moving by itself:** it rests on a customer's card long enough to read it (3s plus 50ms a character, 5 to 12s; the invitation 4s), then turns on in about a second, sweeping past the brand cards without stopping. A ring round the play button fills while it rests. The mouse over the wheel, or keyboard focus inside it, pauses the rest. It only counts while the wheel is on screen, so nobody misses the first card.
- **The visitor takes over** with a drag or flick (it settles on a card, up to three cards on), a click on a side card (it turns to face up), a sideways trackpad swipe, the arrows on the hub or the arrow keys. It then stays where they left it until they press play. A side card under the mouse rises out of the hub. With reduced motion it never turns by itself (no play button), moves are instant, and the brand words don't scroll.
- **Screen readers:** a carousel ("Customer feedback"), each card a slide ("2 of 5"). Only the card facing up is exposed; new cards are announced only once the visitor turns it. The invitation's link is in the Tab order only while it faces up.
- **States** (`lib/machines.ts`, wheel): play `auto · manual`, motion `turning · resting · paused · dragging · settling · held · still`. On the page: `[data-feedback][data-play][data-motion][data-active=<card>]`, cards `[data-card=quote|words|invite|logo][data-current]`.
- **Admin > Feedback:** no photo any more (the `photo_path` column stays, unused and empty). Each language's words can be up to 240 characters, with a live count, checked again on saving.
- **Checked** in a browser:
  - The wheel's behaviour, 25 of 25: turning, sweeping past the brand card, hover pause, click, drag, trackpad, arrows, play, keyboard focus, phone swipe, reduced motion, no sideways scroll.
  - That it waits while off screen.
  - That every card's words fit, from 360px phones to 1920px, in English and Malay. This used a temporary page of clearly labelled sample text up to 240 characters, deleted afterwards. The Malay heading was changed from "Pasukan anda seterusnya?" because "SETERUSNYA?" overflowed the stencil face.

## Revision 18 (2026-11-26): customer feedback in their own words, one voice at a time. Overrides anything below that conflicts with it.

The owner asked for customer feedback on the home page, before the FAQs. It is **real feedback only**: made-up reviews presented as genuine would mislead buyers (and Malaysian consumer law treats fake testimonials as misleading), so the owner chose to add real ones in Admin. Nothing invented is stored anywhere: the section stays hidden until the first real entry.

- **Admin > Feedback** (`/admin/feedback`, table `testimonials`, `supabase/migrations/2026-11-26-testimonials.sql`, to run once): the customer's name as they agreed to be named; team, school or company and what they ordered (EN and BM); their words (EN and BM, at least one; the website shows the visitor's language and falls back to the other, with the right `lang` for screen readers); an optional photo (the team in its kit); order; show or hide. The page reminds the owner to add only real words, with the customer's permission. Screenshots of messages stay in Admin > Photos and show under these in the same section.
- **Home, before the FAQs** (`CustomerQuotes`): the section header as elsewhere ("Customer feedback"), then one customer at a time:
  - Their words large (`text-2xl` → `clamp(1.5rem, 2vw, 1.875rem)`, about 36–44 characters a line) under one small cobalt opening quote mark, then a short cobalt rule, their name and their detail.
  - Their photo beside the words (4:5 on wide screens, 16:10 on phones). When some customers have photos and one doesn't, theirs is a soft blue patch with their initial in the display face, stitched with a dashed line like a sewn-on team badge, so the layout never jumps. When nobody has a photo, the words are set larger (up to 2.5rem) and carry the space alone. A single customer takes about three quarters of the width.
  - The customers are tabs: on wide screens a list on the right with hairlines between, the chosen one with a 2px cobalt bar on the left (the Jersey Guide's chosen-row mark); on phones a row of chips above the words, the chosen one in ink. Arrow keys, Home and End move between them, and focus follows.
  - Choosing a customer fades their words up in (360ms, `.quote-in`); nothing rotates by itself. The first paint doesn't animate.
- **Readable state:** `[data-feedback][data-active=<index>]`.
- **Checked** in a browser with a temporary preview page of clearly labelled sample text (deleted afterwards): click and keyboard switching, the Tab order, the stitched patch, no sideways scroll, desktop and phone; and that the live home page shows no feedback section while there is none.

## Revision 17 (2026-11-26): the contact page, "light through the weave". Overrides anything below that conflicts with it.

The owner asked for a better contact page with Facebook, WhatsApp and the address, and a background image "not fully, just blended with the current background". Their layout reference was a dark page with a big "Get in touch." and an icon list.

- **The background** is the owner's glassy blue swirl (`background.jpg`, 735 × 553, a heavily compressed 30 KB JPEG), rebuilt at high quality by `node scripts/contact-background.mjs`: its 8×8 compression blocks smoothed, enlarged 4× (2940 × 2212) with Lanczos resampling, the glass edges sharpened, its white made transparent with the colour kept (anything within 5.5% of white is fully clear, which drops the photo's background noise), and a trace of grain on the coloured parts only, which stops the big soft gradients from banding. Result: `contact-background.webp`. Next serves each screen a resized copy (phones 1200px, about 190 KB; a retina laptop the full 2940px, about 980 KB, because the picture fills its area by height and is drawn about 90% of the window wide). The image address changes whenever the file's content does, so nobody is left with an old copy.
  - **Wide screens:** the right of the page from 36% to the window's edge, up under the frosted header, its bright core to the right of the words (`object-position: 72% 50%`). It fades in very gently toward the text column (fully there by 48% of its width) and out at the bottom (`.contact-art`). Light on light, so the fades never turn grey.
  - **Phones and tablets:** the whole swirl as a 4:3 band (up to 384px tall) between the intro and WhatsApp, its top and bottom softened.
  - It has lavender in its highlights by nature. (An earlier blue silk on black was used here first: once with its black faded into the white, which looked like smoke, then with the black removed and its hue pulled onto one blue after the owner called it purple. The owner then replaced it with this image.)
- **One reading column on the white**, left: "Let's talk" (on wide screens a little smaller than other pages, `clamp(3rem, 6.6vw, 6.25rem)`, so "BERBUAL" fits its half at every width), the intro, then:
  - **WhatsApp, the main way:** a 48px green ring with "Chat on WhatsApp" (`text-2xl`), "For questions, quotes and orders.", and a green "Start a chat" button, both indented to the title on wider screens. No phone number: the owner asked for just the button and the description. Green is used only here.
  - **Below a hairline, side by side:** Facebook (past work) and "Find us" (the address from `lib/business.ts`, "Open in Google Maps"), each with an outline ring, a title, one line and a blue link. The whole block is the link's target.
- **New words:** "Find us" / "Lokasi kami", "Open in Google Maps" / "Buka di Google Maps".

## Revision 16 (2026-11-25): the flow between pages. Overrides anything below that conflicts with it, including the "Page transitions" paragraph further down (`IntentLink` and hand-written `transitionTypes` are gone).

The owner asked for the flow through the whole system to improve, with good transitions. What was wrong: footer and About links didn't slide at all; a slow page gave no sign that the click had worked; going back from a design dropped the visitor at the top of a 392-design catalogue; switching language cut instead of fading; a removed design or a mistyped address showed a bare page with no header or footer.

- **Every internal link is a `FlowLink`** (`components/site/FlowLink.tsx`). It works out its own direction from `lib/flow.ts` (Home 0 · Catalogue 1 · a design 1.5 · Guide 2 · About 3 · Contact 4): further along the order slides the page left (`nav-forward`), back along it slides right (`nav-back`). Header, footer, home, About, product breadcrumbs and the 404 page all use it, so every page change has the right slide. `intent` preloads the whole page on mouse over, focus or touch (product cards), so the photo still morphs into the product page.
- **No direction, gentle rise.** The browser's Back and Forward carry no direction, so the new page rises 12px and fades in (`page-reveal`, 210ms after a 120ms wait) instead of sliding the wrong way.
- **A page on its way.** While a clicked link's page loads, a thin bar runs along the bottom edge of the header (in the header's text colour) and the cursor shows progress (`html[data-navigating]`). It waits 120ms, so quick pages never show it.
- **Loading skeletons** for the two pages that can be slow, the catalogue and a design (`loading.tsx` with `RouteSkeleton` and `Bone`). They mirror the real layout (header, filters, a grid of square cards; breadcrumb, photo, order panel), wait 150ms before showing (also with reduced motion), pulse gently, and fade out in 150ms as the page rises in. A page preloaded on hover never shows one. Screen readers hear "Loading…" ("Memuatkan…").
- **Back to your place.** Leaving the catalogue remembers the view (category and search), how many designs were loaded and how far down it was (`sessionStorage`, this tab only). The product page's breadcrumb (`returning`) and the browser's Back bring the visitor back to exactly that: same designs, same spot, drawn before the frame is painted so nothing jumps. The menu, footer and every other link open the catalogue fresh at the top. The `restore` event in the catalogue machine only ever adds designs, never removes them.
- **Language crossfade.** EN | BM fades the page in place (150ms out, 200ms in) instead of cutting.
- **Not found, inside the site.** A removed design and a mistyped address both show the website's own page (`app/(site)/not-found.tsx`, reached through the catch-all `app/(site)/[...missing]`): the header, footer and WhatsApp button stay, with "Error 404", "Page not found" ("Halaman tidak dijumpai"), one line, and two ways on: Browse catalogue (primary), Go to home page. The answer is a 200 with `noindex` (Next's rule once a page has started streaming), so search engines still drop it. The bare root `app/not-found.tsx` is left for Admin addresses.
- **Checked** in a browser: directions from the menu, footer and breadcrumb; the bar and skeleton on a throttled connection and gone on arrival; return to place by breadcrumb and by Back (72 designs, same scroll position); a fresh catalogue from the menu; the language crossfade; card to product without a skeleton; the 404 on desktop and phone. Flow 15 of 15 (twice), not-found 10 of 10, and Revision 15's state machines still 33 of 33.
- **Known limit (dev server only, as far as seen):** React hands a link's direction to the next update made inside a React transition. If anything else makes one while the page is still loading, the page arrives with the gentle rise instead of the slide. On the dev server this happened in 3 of about 16 tries, on slow loads (the ones timed took about 3.5s). Next's dev server makes such updates when it recompiles, the likely cause, though it wasn't caught in the act. The catalogue's own loading of more designs and its category chips were checked and don't cause it.

## Revision 15 (2026-11-25): explicit state machines. Overrides anything below that conflicts with it.

The owner asked for every implicit state machine to be found and made explicit, so the experience for visitors (UX), for developers (DX) and for AI agents (AX) all improve, without breaking anything.

**Found:** 22 client components with state. Most hold one plain value (a quantity, a zoom position) and stay as they were. Six were state machines hidden in separate flags; they are now explicit, in `src/lib/machines.ts`:

| Machine | States | Was | Now fixed |
|---|---|---|---|
| Close-up (home row) | closed · open · closing | `active` + `closing`, so "closing nothing" was possible | A second Escape while it flies back is ignored; arrows only step while open |
| Product photos | inline · fullscreen (+ photo) | `fullscreen` + `index` + a swipe position kept in state | Focus moves into full screen and back to the photo; a swipe no longer re-renders the gallery |
| Header | look: clear · frosted · night · solid; place: shown · tucked | five booleans and `&& !open` checks in the class list | One look at a time, from one function |
| Phone menu | closed · open | its own scroll lock | Closes when the page changes, including Back (it used to stay open with scrolling locked) |
| Catalogue | category + search + pages; paging auto · manual · done | four separate values; "start again from 24" called by hand in five places | One reducer: any new category or search starts again |
| Admin delete | idle · asking · deleting | `asking` + `pending` | Asking focuses Cancel (a stray Enter can't delete); Escape cancels; focus returns to Delete |

- **Overlays** share `src/lib/overlay.ts`. Page scroll is locked by one counter, so the menu, close-up and full screen can never undo each other's lock. `globals.css` sets `scrollbar-gutter: stable`, so the page never shifts sideways when it locks. `useEscape` and `useFocusReturn` complete the set.
- **Readable state:** each machine shows its state on the page (`data-state`, `data-look`, `data-place`, `data-paging`, `data-motion`). The full list is in `AGENTS.md`, under "notes for agents".
- **Checked** by driving each machine in a browser, 33 of 33: open, step, close and double Escape; focus in and out; scroll lock and release; Back with the menu open; paging restarts; header looks on each kind of page.

## Revision 14 (2026-11-25): three promises on the home page, the address, the hometown, and structured fabrics. Overrides anything below that conflicts with it.

- **Promises (home):** "Unlimited free design", "No minimum order", "Free delivery" (BM: "Reka bentuk percuma tanpa had", "Tiada minimum tempahan", "Penghantaran percuma"). They are the first thing under the hero, at the top of the About band's black, above "About us". Each has a line icon in a 48px ring (`PenIcon`, `ShirtIcon` for "even one piece", `TruckIcon`, in `ice`) and a semibold white label. Wide screens: three columns with white/12 hairlines between. Phones: one column, icon beside the words. A list labelled "What every order gets" for screen readers.
- **Address (footer):** 320-B, Jalan Permint Jaya, 21080 Chendering, Kuala Terengganu, Terengganu, the third item under "Talk to us", with a map-pin ring like WhatsApp and Facebook, in an `<address>`. It links to Google Maps. The lines live in `src/lib/business.ts`. The language switch is no longer in the footer (header and phone menu only).
- **Hometown (About):** the story line starts "Based in Kuala Terengganu, Terengganu, …" ("Berpangkalan di …"), and the jersey back reads "Est. 2026 · Kuala Terengganu, Terengganu".
- **Fabrics (Jersey Guide):** the dark "Any colour" tile is gone. The seven fabrics are grouped by feel, Mesh (Eyelet, Mini Eyelet), Smooth (Interlock, Ultron) and Textured (Diamond, RJPK, Jacquard), in exactly the collar section's layout: the group name and count in the left quarter, the tiles in the same 4-column grid on the right, a hairline above each group. Fabrics and collars now share one column system down the page. Groups are in `FABRIC_FAMILIES` (`lib/guide.ts`); names are in the dictionaries.

## Revision 13 (2026-11-25): the website in English and Bahasa Melayu. Overrides anything below that conflicts with it.

The owner asked for the system to be bilingual, with a button to switch. Their choices: the public website only (Admin stays English); their own text gets a second, Bahasa Melayu box in Admin; a first visit follows the visitor's phone.

- **Switch:** an EN | BM pill, the same as the Jersey Guide's in / cm toggle (white over the dark hero). It sits in the header on wide screens. On phones it sits in the menu, on a "Language / Bahasa" row above the WhatsApp button, because the phone header has no room for it. (It was briefly also in the footer; the owner had it removed, Revision 14.) Each option reads out its language's own name.
- **Which language:** the visitor's saved choice (cookie `lang`, one year), otherwise their browser's language: Malay in any region gets BM, anything else English. Pressing the switch redraws the page in place (no reload, the scroll position stays). `<html lang>` follows; Admin is wrapped in `lang="en"`.
- **Words:** `src/lib/i18n/` holds one list of the two languages (`locales.ts`), the English dictionary (`en.ts`) and the Malay one (`ms.ts`), which is typed against the English, so a missing or extra key fails the build. Sentences with numbers or names are written whole by each language (`t.catalogue.showing(24, 392)`). Server components call `getDictionary()`, client components `useI18n()`.
- **Owner's text:** the tagline, headline, sub-headline, About text and highlights (Settings), category names, FAQ questions and answers, photo captions, and product badges and descriptions each have a Bahasa Melayu box in Admin (`*_ms` columns, `supabase/migrations/2026-11-25-bahasa-melayu.sql`, which also fills in starting translations). An empty Malay box shows the English. Photo titles are names, so they have no second version.
- **Kept as is in both languages:** the brand, design codes (A001), collar style names (V-Neck Diamond) and the WhatsApp message, which stays in the owner's Malay template whatever the page language (a sizes question names the chart in Malay too).
- **Glossary (Malay):** design = rekaan, order = tempah / tempahan, jersey = jersi, size = saiz, collar = kolar, catalogue = katalog, sublimation = sublimasi. The Malay was drafted by Claude: the owner reads it before launch.
- **Search engines** see the English site: both languages share the same addresses.

## Revision 12 (2026-11-25): the Jersey Guide page (`/guide`). Overrides anything below that conflicts with it.

**What it is.** One page for size charts, fabrics and collar types, between Catalogue and About in the menu ("Guide") and in the footer's Explore list. Product pages link to it with a quiet "Size chart" link on the Sizes line. The brief it was built from is `docs/jersey-guide-prompt.md`; the data is in `src/lib/guide.ts`.

**Layout, top to bottom.**
- **Header:** `text-display` "Jersey Guide" and one line on the left (7 cols). On the right (5 cols), an index of the three sections as hairline rows in `text-h2`, the same pattern as the About page's category rows: the name slides right and turns `primary-text` on hover, with a count and a down arrow on the right.
- **Size charts** (`#sizes`): catalogue chips for the cut (Short sleeve · Long sleeve · Muslimah), catalogue-style underlined tabs for Adults · Kids, and a small in · cm switch. The choice is kept in the address (`?cut=&age=&unit=`) with `history.replaceState`, so the shop can send a link to one exact chart. Below: the measurement diagram (5 cols, sticky beside the table on large screens) and a real `<table>` (7 cols): Size · Chest · Length · Sleeve. Chest comes first because it's what people choose by. Tapping a size marks its row (`surface` fill, a 2px `primary` bar on the left) and writes its numbers onto the diagram. Pointing at a column turns that measurement line blue. "Save this chart (JPG)" downloads the owner's own chart image. "How to measure" ends the section as three numbered steps.
- **Fabrics** (`#fabrics`): 7 fabrics (Eyelet, Mini Eyelet, Interlock, Diamond, RJPK, Ultron, Jacquard) in the product grid (2 / 3 / 4 per row). Each one is a square close-up photo in a `surface` tile, then the trade name (the same in both languages) and a one-line description. The eighth cell is an ink (`bg-fg`) tile, "Any colour", which says the photo colours only tell the fabrics apart, because sublimation prints onto white fabric. The photos (`public/guide/fabrics/*.webp`) are generated close-ups, one colour per fabric, in the same swirl framing as the owner's reference shots. Swap in real photos of the shop's own fabric when there are some, and keep the square crop. RJPK and Ultron are best guesses until the owner confirms them.
- **Collar types** (`#collars`): one hairline row per family (Round neck, V-neck, Retro collar, Mandarin & collared), with the name on the left in 3 cols and square `surface` tiles in 9 cols (2 / 3 / 4 per row). Each tile shows the drawing, the name and a code (R01, V03, C02, M04) that customers type on WhatsApp. The owner approved the codes and the "next size up" tip on 2026-11-25. "New" uses the product card badge. The tiles aren't links, so they have no hover.
- **Closing band:** `text-h1` "Not sure about a size?" and the WhatsApp button. The message is the owner's Malay template and names the chart being viewed. It is hidden when no WhatsApp number is set.

**Line diagrams are allowed here.** The measurement diagram (`MeasureDiagram.tsx`) and the collar drawings (`CollarArt.tsx`, 19 styles) are technical drawings, not product art, so they don't break Revision 2's "no jersey pictures or drawings" rule. They share one hand: 1.5px ink outlines (`vector-effect: non-scaling-stroke`), round joins, no fills, no shading, and secondary seams at 1px in `fg-subtle`. Measurement lines are dashed `fg-subtle` with end ticks, and turn solid `primary` only while pointed at. Values are set in the display face and labels in Inter. The collars were redrawn by hand from the owner's reference sheet, because those images are about 80px per collar and carry another brand's lettering. Don't put the reference images on the site.

**Motion.** Switching cut fades the outline and the table in (`fade-in`, 200ms). Measurement lines change colour in 150ms. Nothing else moves except the site's existing `reveal` / `reveal-wipe`.

## Revision 11 (2026-11-24): sub-categories, pop-and-fade, and a lighter site for hundreds of designs. Overrides anything below that conflicts with it.

**Sub-categories.** A category can sit under another one, one level deep (`categories.parent_id`, `supabase/migrations/2026-11-24-subcategories.sql`). Jerseys holds the catalogue's three folders: Sport Series, Batch Series and Batik Series. Helpers are in `lib/categories.ts`.
- **Catalogue:** the chips show main categories only, and their counts include their sub-categories. Choosing Jerseys (or one of its series) opens a row of series tabs under the chips, inside the sticky bar: "All Jerseys", then each series, with an underline on the chosen one (quieter than the filled chips, so the two levels read as two). Inside a series, the parent's name stands above the title ("Jerseys / Sport Series"). The address stays `?category=<slug>`, a series slug included. Search also matches a parent's name. On phones, where both rows scroll sideways, the chosen chip and tab slide into view.
- **Product page:** the trail reads Catalogue / Jerseys / Sport Series.
- **Footer and About:** main categories only.
- **Admin, Categories:** "Sits under" picks a main category. Sub-categories are listed indented under their main category, tied to it by a thin line. A main category's count includes its sub-categories. A category with sub-categories stays a main category. Deleting a main category keeps its sub-categories, which become main categories.
- **Admin, Products:** the category picker lists "Jerseys › Sport Series". The list's chips work like the catalogue's: main categories, then "In Jerseys:" with its sub-categories. Each row shows the category path.

**Home row, pop and fade.** The tile under the mouse, or with keyboard focus, pops out (poster `scale: 1.06`, lifted 12px, deeper shadow) and the others fade to 40%, over 300ms `ease-enter`. Each tile is its own layer, so this never repaints the moving row. The row's edge mask reaches 3rem above and below it, so a popped poster and its shadow are never clipped. Scrolling the page pushes the row again (Revision 10 had removed it): the push builds over about 150ms and fades over about a second, so it follows the scroll without lurching.

**Lighter with hundreds of designs:**
- **Catalogue:** draws 24 cards, then 24 more as the visitor nears the end (3 times automatically, then a "Show more designs" button, so the footer stays reachable), with "Showing 72 of 392" above it. Any new filter or search starts again from 24. It reads only the fields a card needs. HTML went from 1.27 MB to 222 KB (dev).
- **Home:** reads up to 8 designs for the row instead of the whole catalogue.
- **Admin, Products:** 50 per page with Previous / Next and "Page 2 of 8 · 51–100 of 392", plus a name search (it works for codes, e.g. "A149"), all on the server.
- **Database:** an index on `products (is_active, sort_order, created_at desc)` for the public lists.

## Revision 10 (2026-11-24): the home page Best sellers row is larger and smoother, with no pause button. Overrides Revision 3 where they conflict.

The owner asked for the moving row to be larger, better designed and smooth, without the play/pause button. The tiles held the square posters inside a frosted panel with padding, so each poster was only about 216px wide on a 1440 screen.

- **Tiles:** each poster fills its tile edge to edge: about 432px on desktop (`clamp(17rem, 34vw, 27rem)`) and 74vw on phones, `rounded-[1.5rem]`, with a hairline and a soft layered shadow (`.showcase-poster`). Under it, the category, then the name in `text-lg` semibold, as on catalogue cards.
  - 347 of the 392 posters are square. The 45 slightly wider ones (about 3.5%) fill the square with `object-cover object-left`: a sliver of frame goes on the right, never the code on the left.
- **Hover (mouse):** the row slows softly to a stop; the tile lifts 6px, its shadow deepens, the poster zooms to 1.03 and a "Take a look" pill rises. Keyboard focus stops the row and lifts the tile too. Other tiles no longer dim.
- **Band:** the studio floor fades into the page at the top and bottom (`.showcase-floor`), and tiles fade in and out at the screen edges (`.showcase-edges`), so the band has no hard edges.
- **Motion:** a steady 36px/s.
  - The loop length is measured exactly (each tile carries its own right spacing, and there is no list padding), so the wrap no longer jumps 6 to 10px.
  - Stopping and starting ease over about a second.
  - Scrolling the page no longer pushes the row (that burst read as a lurch).
  - Photos load once the row is within 800px of the screen, so none pops in while it moves.
- **No pause button.** The row still stops under the mouse, on keyboard focus and while dragged, and stays still with reduced motion.

## Revision 9 (2026-11-24): product photos are square and uncropped. Overrides "Product card" and "Product page" below where they conflict.

The owner's catalogue is 392 square posters ("CATALOG WEBSITE TP": Batch, Batik and Sport series), each with its design code printed along the left edge and "Accept urgent order" on the right. A 4:5 `object-cover` frame cut about 11% off each side, so the codes disappeared. The owner chose square frames that show the whole photo.

- **Product card** (catalogue, "You may also like"): image tile `aspect-square`, photo `object-contain` on `surface`. The second photo on hover is `object-contain` too.
- **Product page:** the main photo (and the "Photo coming soon" tile) is `aspect-square`, `object-contain`; the hover magnifier uses `fit="contain"` so it stays lined up. Thumbnails are unchanged.
- **Names:** each poster is a product called by its series and printed code, e.g. "Sport A001", "Batik A282", "Batch A020". That is what customers quote, and what the product page's WhatsApp message carries. Codes printed with an extra 0 ("A0149") are named like the rest ("Batch A149").

## Revision 8 (2026-11-24): the About us band on the home page. Overrides anything below that conflicts with it.

It replaces the one-line About strip under the hero. The owner asked for an exclusive section on their gradient ("download (2).jpg", now `about-mist.jpg`), with a centred title, a written sentence, and a centred, interactive "Read our story" button. It should be significant without overshadowing the page. Then they asked for the gradient reversed: black on top, white at the bottom.

- **Flow:** the hero's fading bottom dissolves into black, because the band's background reaches up behind it (`top: -40svh`, the hero is `z-[1]`). The copy sits on that black. Below it, the gradient (upside down) lightens through navy and blue to a bright horizon and mists into the page's white, straight into the moving strip and the best sellers.
  - The last join fades the background to transparent, so the page itself shows through, with no colour step.
  - The gradient's flat pale end (its last 30%) stays below the band, where it only read as a grey stripe before the white.
  - The image is a vertical gradient, so it is stretched to the band's width (`object-fill`) rather than cropped.
- **Copy:** centred. "About us" in `text-h1` (squeegee wipe), then one sentence written for the band: "We take your team's idea from a rough sketch to finished kit. Every piece is designed with you and printed in full sublimation, so the colour lives in the fabric." It is `text-balance`, so no single word is left on the last line. Contrast measures 20:1 for the title and 10.8:1 or more for the sentence.
  - It no longer shows the owner's Admin About text; the About page still does.
- **"Read our story"** (`StoryLink`): an outlined pill, quieter than the hero's white button.
  - Hover or keyboard focus: white ink sweeps in from the left (`clip-path`, 300ms `ease-enter`; out in 200ms `ease-exit`), and the label turns dark exactly where the ink has passed.
  - Mouse nearby: it leans up to 8px toward the cursor, eased.
  - Press: the usual `.btn` press, then the About page sliding forward.
  - The ink and the lean are off on touch screens and with reduced motion. Focus rings on the band are `ice`.
- **Size:** about 600px tall on a 1440 screen and 520px on a phone, against a 900px hero.

## Revision 7 (2026-11-24): the home hero follows the owner's reference "Group 1.jpg". Overrides Revision 6's background, image placement and bottom edge; its copy, script face, volt colour and motion stay.

- **Layers** (`HeroArt`):
  - **Light streaks:** the owner's wallpaper ("4K & HD Wallpapers - WallpaperCat.jpg", 736×414), upscaled 4× with Real-ESRGAN (`hero-streaks-hd.jpg`, 2944×1656). It covers the whole hero at 60% opacity over `#04060B`. Fitted against the reference, it sits at plain cover, centred, at 62% brightness.
  - **Three designs,** each at 60% opacity so the streaks show through:
    - Batik (`hero-fig-batik.webp`): cut by the left edge.
    - Jersey (`hero-fig-jersey.webp`): centred, behind the copy.
    - Polo (`hero-fig-polo.webp`): cut by the right edge.

    They are the owner's "Untitled design (1)/(2)/(3).png" as 4:5 WebP. Those files are soft at full size, so the figures were rebuilt in HD (owner's request): each was reduced to the detail it really holds, upscaled 4× with Real-ESRGAN (on black), then given back its original cut-out. The edge was tightened slightly and corrected for the black, so there is no light halo or dark fringe. The result is 2800px tall, WebP quality 95, and the site serves it at quality 90.
- **Arrangement:** the designs stand on a "stage" with the reference's shape (2311×1341). Their places were found by matching each image against the reference, as percentages of the stage (left / top / width):
  - Batik −7.16% / 20.4% / 35.81%.
  - Jersey 31.51% / 34.08% / 37.11%.
  - Polo 72.66% / 23.09% / 35.55%.
- **Wide screens:** the hero fills the window (`max(100svh, 42rem)`). The stage is as tall as the hero and centred: wider windows show more streaks at the sides, narrower ones cut the batik and polo more. The eyebrow sits 18% down, as in the reference. The designs shift up to ~9px with the mouse; the streaks stay still.
- **Phones and tablets:** the copy first. Then the stage, 150vw wide, pulled up under the buttons.
- **Bottom:** the whole hero fades to transparent over its last 20% (phones: the stage's last fifth), eased. The page's own background shows through, so the join is seamless (owner's request: "blend through, clean, continuous").
- **Readability:** the subtitle and buttons cross the jersey's light shoulder panels. A soft dark pool behind them (`.hero-sub::before`, no text shadow) keeps the subtitle's darkest spots at 4.2–7.1:1 (average 11:1). Without it they measured 2.3–5.4:1 on the same screens.
- **Not used any more:** `hero-bg-web.png` (Revision 6) and the earlier hero images stay in `public/`, unused.

## Revision 6 (2026-11-24): centred home hero. Overrides anything below that conflicts with it.

The owner supplied a new hero image and a mockup ("Hero Banner" folder: `output/website-hero-mockup.png`, its source `style/website-hero-mockup.html`, the image notes in `style/STYLE.md`). For the home hero only, this replaces Revision 5's placement and section 3's "never everything centered" rule. It also replaces Revision 2's "no eyebrow labels" rule.

- **Background:** one image, `public/assets/images/hero-bg-web.png` (3840×2160, no text).
  - What it shows: dark navy, blue light streaks on the right, and the three designs, worn, in a halo.
  - Geometry: the top ~48% is empty for the copy; necks at 50% of its height; shirt hems at ~88%; models centred across 28–72% of its width.
  - It replaces the wave artwork and the separate photo; those files stay in `public/` but are no longer used. Its alt text names the three designs.
- **Hard rule:** the copy (eyebrow to buttons) never covers the shirts. The necks sit exactly 2.5rem (`--hero-gap`) under the buttons at every size: one step on the 8px grid, so the copy and the shirts read as one group (the owner found a ~130px gap too loose, 2026-11-24).
- **How:** at every size the image follows the buttons in the page flow. It is pulled up by half its height less the gap, so its empty top slides behind the copy. It is centred, and the section clips its sides. The hero's height is the result; it is not set.
  - Phones and tablets: 210vw wide, so the shirts fill ~92% of the screen. Its top fades in, because the image's top-centre is a lighter navy than the section's `#04060B`. Buttons stack full width below 400px.
  - Wide screens (≥1024px): its height (`--hero-img`) is the largest of three things:
    - 56.25vw, so it is never narrower than the screen.
    - Twice the copy's height plus the gap, so its top reaches the top of the hero with no seam.
    - What fills the window plus 6rem, so a taller window gets bigger shirts instead of an empty band.

    It is capped at 117.6vw, where the shirts fill ~92% of the width.
- **Image quality:** `sizes` says 170vw on wide screens and 210vw on phones, because the image is drawn wider than the screen. With `100vw` the browser downloaded a smaller copy and stretched it, which looked soft. The 3840px source is sharp at full size; it is served as WebP at quality 90.
- **Bottom:** a fade into the white page in the last 8% only, below the hems. There is no blur band any more: it blurred the shirts.
- **Copy:** centred.
  - Eyebrow: the first two phrases of the moving strip, with a volt diamond and two hairlines. It is decorative (`aria-hidden`).
  - "FROM CONCEPT,": Shock Surgent, `clamp(3rem, 4.8vw, 6rem)`.
  - "to fabric.": the script line. The subtitle and buttons sit under it.
- **Script face** (`font-script`, Purgatory) has one job: the hero headline's last line, when there are two or more lines.
  - Lowercase, volt, 1.26× the first line, rotated −4° and shifted right like a signature, above line 1 in the stacking order.
  - Its tallest letters overlap the bottom ~23px of line 1 at 1920px, the same as the mockup.
  - It is never put in an `overflow: hidden` box (the swashes would be cut). `padding-bottom: 0.65em` keeps the "f" tail clear of the subtitle.
  - With one line, everything stays in the display face.
- **Colour `volt` #4DB5FF** (the image's light core, about 8.7:1 on the hero) has two uses only: the script line and the eyebrow's diamond.
- **Motion** (still one load moment):
  - Line 1 rises out of its mask (700ms, from 100ms).
  - The script line is written in with a left-to-right `clip-path` wipe (`.hero-sign`, 700ms, from 380ms). Its insets reach past the swashes, and no clip is left once it has played.
  - The subtitle (640ms) and buttons (720ms) follow.
  - The image shifts up to ~9px with the mouse on wide screens. It no longer zooms.
  - With reduced motion nothing moves.
- **No** glow or text-shadow on text, no gradient text, no glass. The buttons keep `.btn`.
- **Licence:** Purgatory is 1001Fonts "Free For Personal Use" (licence text in `src/app/fonts/`). A business website is commercial use, so it needs the author's written permission before going live, like Shock Surgent, Vorcas and Haunted Varsity.

## Revision 5 (2026-11-23): the home hero shows the designs, worn. Overrides anything below that conflicts with it.

The owner asked for their photo of three designs worn by models (batik shirt, jersey, polo) in the home hero. They wanted the hips-to-legs to fade out like the hero's own fade, and the photo slightly see-through so it blends into the background. It replaces the earlier idea of three separate garment cut-outs.

- **The photo:** `public/assets/images/hero-designs.webp`, the owner's "Untitled design.png" trimmed to the figures (2400px WebP, transparent background). It lives in `HeroArt`, under the hero's bottom blur and fade, so the legs fade out the same way the background does.
- **Blending** (`.hero-team-fade` in `globals.css`):
  - 86% opacity, so the waves show faintly through it.
  - `brightness(.85) contrast(1.05)`, so its edges sink into the black.
  - The neck cut softens at the top. From the hips (about 78% down) the photo dissolves, eased so there is no edge.
  - No glow, colour wash or blur on the photo itself: the shirts keep their real colours.
- **Placement** (`.hero-home`, `.hero-team`, `.hero-copy`):
  - Wide screens: bottom right, on the text's right margin, its top tucked just under the headline. Its size comes from the room left under the headline, capped so it never reaches the subtitle or the buttons. It assumes a two-line headline; a third line would sit over the shoulders.
  - Phones and tablets: across the top, with the headline starting at the hips.
  - The hero text now starts at the top instead of being centred.
- **Motion:** the photo is part of the one load moment (`hero-fade`, 700ms, arriving after the second headline line). It follows the mouse at 0.4 of the waves' shift, for depth. Both are off on touch screens and with reduced motion.
- **Loading:** `loading="eager"` with `fetchPriority="high"`, not `preload`, because the largest image differs between phone (the photo) and desktop (the waves).
- **Revision 2's photo rule:** "No jersey pictures until real photos exist" is met. The owner supplied this photo.

## Revision 4 (2026-11-23): the About page is dark. Overrides anything below that conflicts with it.

The owner asked for a dark About page modelled on a reference: a dark gradient page, "About us" over a photo with a curved edge, a centred mission statement, frosted cards over a large image, team cards and a timeline. It uses their satin image as the background, adapted to a jersey brand, with the long About text made short and easy to scan.

- **Idea: the page is a garment.** The owner's black-and-blue satin (`about-satin-hd.jpg`, upscaled 4x) is fixed behind the whole page, so the content scrolls over the fabric. It sits at 80% opacity on `night`, dimmed behind the text: on the left on wide screens, across the full width on phones.
- **The seam:** the hero ends in a curved edge (`.about-veil`, an SVG mask) with a dashed stitch line along it. Below it, a night veil (66–80%) keeps text readable. The veil thins behind the closing call to action, then ends in black. The footer joins it with no white fade and no gap (`data-dark-page`, see `globals.css`).
- **Patches:** panels use `.patch`, a translucent panel with a dashed "sewn" line just inside the edge. Only the three value patches are frosted (backdrop blur), because they sit over the jersey back. Nothing else is glass.
- **Jersey back:** a "TURBOPRINT" name bar and an outlined "26" (Est. 2026), in type only. It takes the place of the reference's large photo. The rule against jersey drawings (Revision 2) still stands.
- **Content, in order:**
  - Lead: the first sentence of the About text in Admin.
  - Statement: the tagline.
  - Three values.
  - "What we make": the catalogue's categories, each a link to its designs, plus the Highlights.
  - Five order steps.
  - Team photos, only once they're uploaded.
  - The WhatsApp call to action.

  The wording of the values and steps lives in `AboutView.tsx`.
- **Header on dark pages:** transparent over the hero, and frosted night (`bg-night/70`) below it, never the white bar.
- **Colour:** `night` #050813 for the ground. `ice` #A3B6FF for blue text on dark grounds (9:1). Focus rings on every dark ground (About, home hero, dark header, footer) are `ice`, because the ink-blue ring is only about 2.4:1 there.
- **Labels above headings:** only one, "Our story", because the statement under it isn't a section name. The other sections are named by their headings, which match the jump links at the top.

## Revision 3 (2026-11-23): motion and interaction. Overrides anything below that conflicts with it.

Every interaction serves the flow **find a design → look closely → order on WhatsApp**.

- **Motion tokens** (`globals.css`): UI durations are 100, 150, 200 or 300ms. Page transitions take 400ms, and the hero entrance 700ms (large type travelling its own height). `ease-enter` is used for things arriving, `ease-exit` for things leaving, `ease-move` for things travelling. Only position, scale and opacity animate, plus `clip-path` for the heading wipe. Never width or height.
- **Tailwind v4 gotcha:** `translate-*` and `scale-*` set the separate `translate` and `scale` CSS properties, not `transform`. List those in `transition-[…]`. Never combine a `scale-x-0` class with an inline `transform` (they multiply).
- **Page transitions** (React `<ViewTransition>`): every page is wrapped in `PageTransition`. Links carry a direction: `transitionTypes={["nav-forward"]}` going deeper (menu order: Home → Catalogue → product → About → Contact) and `["nav-back"]` going up. A product photo morphs from its card into the product page (`productPhotoName(slug)` must be unique on a page). Product links use `IntentLink`, which fully preloads the page on hover, focus or touch so the morph can pair up. The header is anchored (`site-header`) and never slides.
- **Navbar:** transparent with white text over the black home hero (`data-hero`), frosted white elsewhere. It slides away while scrolling down and returns on scroll up (except on the catalogue, where the filter bar sits under it). A scroll-progress line runs along its bottom edge.
- **One orchestrated load moment:** the hero headline rises line by line, then the subtitle and buttons follow. The waves shift with the mouse on mouse devices only.
- **Scroll reveals** (`.reveal`, `.reveal-wipe`): scroll-linked and reversible, used only on headings and key blocks, never on every element. `.reveal-wipe` is the "squeegee pass" for big headings.
- **Best-sellers row:** drifts by itself, scrolling the page speeds it up, it can be dragged or flicked, and it pauses on hover or focus. A visible pause button is required for moving content.
- **Reduced motion:** all of the above switches off: no drift, no slides, no reveals, and content is shown immediately. Test it with the browser's "reduce motion" setting.

## Revision 2 (2026-11-22). This overrides anything below that conflicts with it.

The owner asked for gradient backgrounds, maximum use of their own fonts, and a high-end look that doesn't read as generated.

- **Light theme (owner's request, 2026-11-22):** white background (#FBFBFD) and ink-black text (#0B0D14). This replaces the "Dark-only site" rule in section 1. Sublimation really does print onto white fabric, so the light version is the more literal version of the idea.
- **Idea: dye-sublimation.** Ink turns to gas and bleeds into fabric, so the gradient is the *printed field* the page sits on. `.ink-field` puts a cobalt bloom (strongest at the top right, away from the headline), a cyan bleed and a soft periwinkle shadow on white. The primary button is an ink-black pill. WhatsApp buttons use dark text, because white on that green fails contrast. `.grain` adds a fabric-grain overlay. Use the field only as **bookends**: hero, footer, the mobile menu, and the category-row hover fill. Never put it on repeated cards.
- **Fonts, each with one job** (loaded with `next/font/local` from `src/app/fonts/`):
  - **Shock Surgent** (`font-display`, `.text-display/.text-h1/.text-h2`): logo, headlines, section titles, step numbers, kit preview.
  - **Vorcas** (`font-speed`): speed only. The moving strip, the ghost "TURBO" behind the hero, and the footer wordmark.
  - **Haunted Varsity** (`font-stamp`, Pian45 Studio): the single "Ready to order?" headline, kept on one line by sizing it to the container width. (Replaced Rusted.)
  - **Inter**: all body and UI text.
- **Removed as generated tells:** monospace caps labels, eyebrow labels above headings, 01/02 numbering on things that aren't a sequence (steps keep numbers), arrows inside buttons, em-dash separators.
- **Shape:** pill buttons. The primary button is paper-white on the field, with no second blue. Tiles use a 6px radius and hairlines at `white/8–15`.
- **No jersey pictures or drawings until real photos exist.** Products without photos show a quiet tile with the name and "Photo coming soon".
- **Licence:** Shock Surgent, Vorcas, Haunted Varsity and Purgatory (added in Revision 6) are all personal-use only. Buy commercial web licences before going live, or swap them for licensed or free fonts in `app/layout.tsx`.

**Direction: "Race-kit spec sheet."** TurboPrint should look like a performance teamwear label, not a sci-fi template. The futuristic feel comes from **precision**: sharp edges, condensed type, technical mono labels and visible grid lines. It does not come from glow, neon gradients or blur.

> Rule of thumb: if an effect doesn't help someone see or choose a jersey, remove it. The products carry the colour; the interface stays black, white and one blue.

### What changes from the current build (and why)

| Current (reads as generated) | New | Why |
| --- | --- | --- |
| Orbitron headings | Wide, heavy sports display face: **Shock Surgent** (owner's pick), with Archivo Expanded Black standing in until its licence is bought | Orbitron is the default "futuristic" font. A wide, blocky face reads as "turbo" and suits kit numbers. |
| Gradient + glowing headline text | Solid white, very large, tight | Gradient text is the top tell of an AI-made page. Size and weight give the impact instead. |
| Navy-tinted surfaces, cyan glow, blur | True near-black neutrals, no glow, no blur | Makes the jersey photos the brightest thing on the page. |
| Cyan **and** blue | One blue only | Two accents compete. One blue = "this is clickable". |
| Cut-corner shapes on everything | Square corners (0–2px) | Sharp and athletic, without a gimmick repeated on every element. |
| Centered hero, centered CTA box | Left-aligned, asymmetric, product image dominant | Centered everything is the template default. |
| Identical category cards with "01 / 02" | Full-width index rows with a product photo per category | Feels like a catalogue, and shows real products. |
| Pulsing WhatsApp ring, light streak animation | Static button, short hover transitions | Constant motion looks cheap and distracts from products. |

---

## 1. Color

Dark-only site. Neutrals are pure greys (zinc), **not** blue-tinted.

| Token | Value | Role |
| --- | --- | --- |
| `--color-bg` | `#0A0A0B` | Page background |
| `--color-surface` | `#141416` | Product image tiles, inputs, admin panels |
| `--color-surface-2` | `#1C1C1F` | Hover / raised surface, table header |
| `--color-line` | `#26262A` | Hairline borders, grid lines, dividers |
| `--color-line-strong` | `#3F3F46` | Input borders, focus-adjacent borders (decorative only, never text) |
| `--color-fg` | `#F4F4F5` | Headings and body text (18:1 on bg) |
| `--color-fg-muted` | `#A1A1AA` | Secondary text, descriptions (7.7:1) |
| `--color-fg-subtle` | `#8B8B94` | Mono labels, meta, captions (5.9:1). Lowest allowed text colour |
| `--color-primary` | `#2952FF` | **Primary actions only:** filled buttons, active filter, selected size, focus ring. White text on it = 5.6:1 |
| `--color-primary-hover` | `#1F45E6` | Primary button hover (6.9:1 with white) |
| `--color-primary-text` | `#7C97FF` | Blue used **as text** on black: links, active nav, prices on hover (7.3:1). Never use `#2952FF` for small text: it's only 3.5:1 |
| `--color-whatsapp` | `#25D366` | WhatsApp buttons only, with `--color-bg` text (10:1) |
| `--color-success` | `#4ADE80` | Admin "saved" messages |
| `--color-warning` | `#FBBF24` | Admin warnings (e.g. WhatsApp number missing) |
| `--color-danger` | `#F87171` | Delete actions, errors |

**Rules**
- No gradients on text, ever. At most one gradient on the page: a dark fade at the bottom of the hero photo so text stays readable.
- No coloured glows or `box-shadow` halos. No `backdrop-blur` except the sticky nav (and there, solid `bg/90` is preferred).
- Blue appears at most **once per viewport** as a filled element (the main action). Everything else is black/white.

## 2. Typography

Three roles, all self-hosted with `@fontsource` (works offline and on Vercel). Only the **main parts** use the display face; body text stays as it was.

| Role | Font | Package |
| --- | --- | --- |
| Display: logo, headlines, section titles, big numbers | **Shock Surgent** once licensed. Until then **Archivo** at its widest (`font-stretch: 125%`, weight 900) | `@fontsource-variable/archivo` (stand-in) |
| Body + UI (buttons, paragraphs, product names) | **Inter** (unchanged) | `@fontsource-variable/inter` |
| Technical labels, sizes, prices, counters | **JetBrains Mono** | `@fontsource-variable/jetbrains-mono` |

**Font licence (important).** The owner's fonts in `public/assets/fonts` (Shock Surgent, Rusted, Vorcas) are all *free for personal use only*. A business website is commercial use, so none of them may go on the live site until a commercial **web** licence is bought. Shock Surgent is sold by Rahagita Studio (rahagita.com, or MyFonts). Rusted's free version also replaces the digits with a watermark, so it can't show numbers. The zips must not stay in `public/`, because anything there can be downloaded by anyone.

**Switching to Shock Surgent after buying the licence:** put the licensed webfont file in `src/app/fonts/`, add an `@font-face` for it in `globals.css` (declare `font-weight: 100 900` so browsers don't fake a bold), and change `--font-display` to `"Shock Surgent", "Archivo Variable", sans-serif`. Nothing else changes; the `font-stretch: 125%` is ignored by fonts without a width axis.

**Scale** (rem at 16px base). The display face is wide, so sizes are smaller than a condensed face would need.

| Token | Size / line-height | Weight · case | Use |
| --- | --- | --- | --- |
| `text-display` | `clamp(2.5rem, 6.2vw, 5.75rem)` / 0.94 | 900 · UPPERCASE · `-0.03em` | Hero headline, "Ready to order?" |
| `text-h1` | `clamp(1.875rem, 3.6vw, 3rem)` / 1 | 900 · UPPERCASE · `-0.025em` | Section and page titles, category rows |
| `text-h2` | `clamp(1.25rem, 2.2vw, 1.75rem)` / 1.05 | 800 · UPPERCASE | Step titles, smaller headings |
| `h3` | `1.125rem` / 1.3 | Inter 600 | Product names on cards |
| `body-lg` | `1.125rem` / 1.6 | Inter 400 | Hero sub-line, product description |
| `body` | `1rem` / 1.6 | Inter 400 | Default text (never smaller for paragraphs) |
| `text-label` | `0.75rem` / 1.2 | Mono 500 · UPPERCASE · `0.08em` | Category tags, counters, nav index, highlights |
| `small` | `0.875rem` / 1.5 | Inter 400 | Meta, footer, form hints |

**Rules**
- Long text max width `65ch`.
- Headlines left-aligned. Centered text is allowed only for empty states.
- Mono is for **data** (sizes `XS–3XL`, `RM 45.00`, `08 PRODUCTS`, `01/03`). Never use it for sentences.
- Letter-spacing on mono labels stays at `0.08em`. The current `0.3em`+ spacing is too airy.

## 3. Spacing & layout

- **Base unit 4px.** Use Tailwind's default scale; common steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- **Content width:** `max-w-[1440px]` with gutters `px-5` (mobile) → `px-8` (md) → `px-12` (xl). Product grids go wider than text.
- **Section spacing:** `py-16` mobile, `py-24` desktop. Sections are separated by a **1px `--color-line` rule**, not by empty space alone.
- **Grid as structure:** a 12-column grid with visible hairlines in key places (hero, category index, footer columns). Lines are real borders on elements, not a background pattern. Remove `.bg-grid`.
- **Product grid:** 2 cols mobile, 3 tablet, 4 desktop, `gap-x-4 gap-y-10`. Cards have **no border and no box**. Image tile + text underneath.
- **Asymmetry:** hero is 7/5 split (text 7 cols, image 5) or text overlaid bottom-left on a full-bleed photo. Never everything centered.

## 4. Shape & depth

| Token | Value | Use |
| --- | --- | --- |
| `--radius-none` | `0` | Buttons, image tiles, cards, chips (default) |
| `--radius-sm` | `2px` | Inputs, checkboxes, toggles |
| `--radius-full` | `9999px` | Floating WhatsApp button and toggle switches only |

- **No shadows.** Depth = surface steps (`bg` → `surface` → `surface-2`) + hairline borders.
- Remove `.cut` clip-path shapes.

## 5. Motion

- Durations: `150ms` (colour, border), `250ms` (image swap/scale). Easing `cubic-bezier(0.2, 0, 0, 1)`.
- Product card hover: swap to the **second product photo** if there is one (otherwise `scale-[1.03]`), and the name gets an underline. No lift, no glow.
- Allowed signature moment: one **marquee strip** under the hero ("CUSTOM SUBLIMATION — TEAM ORDERS — NAME & NUMBER PRINTING —") in mono, slow (40s loop), paused under `prefers-reduced-motion`.
- Remove: pulsing WhatsApp ring, light streak, hover lift.

## 6. Components

### Buttons (square, `h-12`, `px-6`, Archivo 600, `text-[0.9375rem]`, uppercase `tracking-[0.04em]`)

| Variant | Default | Hover | Focus | Disabled |
| --- | --- | --- | --- | --- |
| **Primary** | bg `primary`, text white | bg `primary-hover` | 2px `primary-text` outline, 2px offset | 40% opacity, no hover |
| **Secondary** | transparent, 1px `fg` border, text `fg` | bg `fg`, text `bg` (inverts) | same | same |
| **Quiet** | text `fg-muted`, no border | text `fg`, underline | same | same |
| **WhatsApp** | bg `whatsapp`, text `bg`, WhatsApp icon left | `brightness-110` | same | same |

Arrow icons sit after the label and move `translate-x-1` on hover.

### Links
`fg` text with a 1px underline at `underline-offset-4`. Hover: `primary-text`. Nav links: no underline; active page = `fg` + 2px `primary` bar under it; inactive = `fg-muted`.

### Navigation
- Height 64px, solid `bg/95`, bottom hairline.
- Left: logo (wordmark). Centre/left: links with mono index (`01 HOME  02 CATALOGUE  03 CONTACT`). Right: one primary "Order" button.
- Mobile: full-screen menu, links at `h2` size, stacked, with the WhatsApp button pinned at the bottom.

### Hero (home)
- Full-width, height `min(88vh, 860px)`, left-aligned.
- Big `display` headline (e.g. **GEAR UP. / STAND OUT.** on two lines), sub-line `body-lg` in `fg-muted`, primary + secondary buttons.
- Right/background: the featured product's photo, large and cropped (owner can set it by featuring a product). Text never sits on the busiest part of the photo.
- Bottom edge: a spec rail of 3–4 mono facts separated by hairlines, e.g. `FULL SUBLIMATION | MIN. 10 PCS | NAME + NUMBER | ORDER VIA WHATSAPP`. The owner edits these in Settings.

### Category index (replaces category cards)
Full-width rows separated by hairlines: `01` mono · category name in `h2` · product count in mono on the right · arrow. On hover the row's background turns `surface` and a small product thumbnail appears. This reads like a catalogue index instead of a card grid.

### Product card
- Image tile `aspect-[4/5]`, bg `surface`, photo `object-cover` (or `object-contain` with padding for cut-out product shots; pick one per site and keep it).
- Badge: top-left, square, bg `fg`, text `bg`, `label` style (e.g. `NEW`). Never neon.
- Below: category in `label` / `fg-subtle` → name in `h3` → price in mono `fg` (or "Ask for price" in `fg-muted`).

### Product page
- 7/5 split: gallery left (main image + thumbnail strip **under** it, square thumbs, active thumb = 2px `fg` border), details right and **sticky** on desktop.
- Name `h1`, price in mono `1.5rem`.
- Sizes: square chips `h-11 min-w-11`, 1px `line-strong` border; hover border `fg`. (They're informational. If the owner wants a "choose size" flow, the chosen size is added to the WhatsApp message.)
- Details as a definition list with hairline rows (`MATERIAL`, `PRINT`, `MIN. ORDER`) rather than a paragraph, where the owner has filled them.
- Full-width WhatsApp button, then a `small` note.

### Filters (catalogue)
Square chips in a single scrollable row; active = filled `fg` with `bg` text (black/white, not blue, so blue stays for actions). Search input on the right. Result count in mono: `08 PRODUCTS`.

### Inputs (admin + search)
`h-11`, bg `surface`, 1px `line-strong` border, radius `sm`, text `fg`, placeholder `fg-subtle`. Focus: border `primary` + 2px `primary/30` ring. Error: border `danger`, message below in `danger`.

### Footer
Oversized solid `fg` wordmark at `display` size, clipped at the bottom edge, above a 4-column hairline grid: Explore · Categories · Connect · Contact. Mono copyright line.

### Floating WhatsApp
Round, `56px`, `whatsapp` bg, bottom-right `24px`. Static (no pulse). Hidden on the product page, where the main WhatsApp button already exists.

### Admin
Same tokens, calmer: `surface` panels with hairlines, Archivo at normal width, h1 at `2rem` not condensed display. Blue only for Save/Add. Toggles use `primary` when on.

## 7. Imagery & icons

- **Photos carry the brand.** Shoot jerseys flat-lay on one consistent backdrop (all dark grey **or** all light grey, never mixed), same angle, same crop, 4:5. Add one or two in-action photos (players wearing the kit) for the hero.
- Admin upload already converts to WebP at 1600px; keep it.
- **Icons:** [Lucide](https://lucide.dev) (`lucide-react`), stroke 1.5, size 20 (16 in labels). Brand icons (WhatsApp, Facebook) stay as their official glyphs, monochrome `fg` except on WhatsApp buttons. No emoji.
- **No** decorative blobs, orbs, grid-pattern backgrounds or stock "tech" imagery.

## 8. Do / don't checklist

- ✅ One blue, used for actions. ✅ Square corners. ✅ Mono for data. ✅ Left-aligned headlines. ✅ Hairlines for structure. ✅ Real product photos big.
- ❌ Gradient text ❌ Glow / neon shadows ❌ Glassmorphism ❌ Orbitron or other "sci-fi" fonts ❌ Three identical feature cards ❌ Everything centered ❌ Pulsing / looping animations except the one marquee ❌ Cyan as a second accent.

---

## Tokens for code

The live tokens are in `src/app/globals.css`, which is the source of truth for colours, fonts and the `text-display`, `text-h1`, `text-h2`, `text-label`, `text-outline` and `btn` classes.

- The older colour names (`ink`, `panel`, `panel-2`, `muted`, `text`, `blue`, `cyan`) still exist as aliases of the new palette. That lets the catalogue, product, contact and admin pages pick up the new look before they are redesigned. Use the new names (`bg`, `surface`, `fg`, `fg-muted`, `primary`…) in new code.
- `.font-display` always renders Archivo at `font-stretch: 125%`.
- Orbitron has been removed. Inter stays as the body font (owner's choice: only the main parts change font).