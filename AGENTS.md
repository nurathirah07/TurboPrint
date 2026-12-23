<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## TurboPrint: notes for agents

- **UI state machines** live in `src/lib/machines.ts`, as plain `(state, event) → state` functions with their states and transitions written out. Components only wire them up. Add a new interactive mode there, rather than as another boolean in a component.
- **Reading the UI's state** (tests, browser automation): every machine shows its state on the page as a data attribute.
  - Home row close-up: `[role=dialog][data-state=open|closing]`. The row itself: `.showcase-rail[data-motion=drifting|paused|dragging|gliding|still]`.
  - Product photos: `[data-gallery][data-state=inline|fullscreen]`.
  - Header: `header[data-look=clear|frosted|night|solid][data-place=shown|tucked]`. The phone and tablet menu (below 1024px) is `#mobile-menu` (present only while open; the button has `aria-expanded`). The full header shows from 1024px.
  - Catalogue grid: `section[data-paging=auto|manual|done][data-shown][data-total]`.
  - Admin delete buttons: `[data-state=idle|asking|deleting]`.
  - Home customer feedback wheel: `[data-feedback][data-play=auto|held][data-motion=turning|settling|dragging|held|still][data-active=<card index>]`. The cards are `[data-slot][data-card=quote|words|invite]`; the one facing up has `[data-current]` and `aria-hidden=false`. It turns without stopping (waiting while off screen). The mouse over it, keyboard focus in it, or a tap on it (phones) holds it. A parked mouse holds it too once the page scrolls the wheel under it, so move the mouse away or keep it off the page when testing.
- **Scroll-linked motion** (`globals.css`, DESIGN.md Revisions 21–22): `.reveal`, `.reveal-step` (with `--i`), `.reveal-wipe`, `.reveal-glide`, `.leave-on-scroll`, the children of a `.stagger-grid`, the home hero (`.hero-copy`, `.hero-stage`) and the wheel's `.wheel-ring` follow the scroll position, not time.
  - A `.stagger-grid` sets each tile's `--i` from its column for a 2 / 3 / 4-column grid (0, 640, 1024px). A grid with other columns needs its own `--i`.
  - Sections meet without lines on the public pages. `.flow-tint` puts a section on the pale silver-blue that fades in and out.
  - A full-page screenshot shows them hidden or half-way. Scroll to each part and capture the viewport, or emulate `prefers-reduced-motion: reduce`.
  - Jump with `scrollTo({ top, behavior: "instant" })`: `html` has `scroll-behavior: smooth`, so a plain `scrollTo` is still gliding when you read the page.
  - Scroll timelines go by the layout box. Find where an element is with `offsetTop` and `offsetHeight`; `getBoundingClientRect` includes its own rise and scale, which are up to 6rem and 94% since Revision 23.
  - Content that can be on a page's first screen as it opens gets `.reveal reveal-quick` (the short range), so it never waits half-faded for a scroll.
- **Links between public pages** use `FlowLink` (`src/components/site/FlowLink.tsx`), never `next/link` directly (except in the root `app/not-found.tsx`, which Next sends with every route). It picks the slide direction from `pageOrder` in `src/lib/flow.ts`; add a new page to that order. `intent` preloads on hover/focus/touch; `returning` marks a link that takes the visitor back to their place in the catalogue.
  - While a clicked link's page loads, `<html>` has `data-navigating` (the header bar shows). Wait for it to go away before reading the new page.
  - Return-to-place state is in `sessionStorage`: `turboprint:return` (set by a `returning` link or the browser's Back, taken once by the catalogue) and `turboprint:catalogue:<category>|<query>` (limit, auto-loads, scrollY).
  - Slow pages have skeletons (`loading.tsx` + `RouteSkeleton`): `[aria-busy=true] .skeleton` while one is showing.
  - Missing pages render `app/(site)/not-found.tsx` inside the site (status 200 + `noindex`, by design).
- **Overlays** (anything covering the page) use the hooks in `src/lib/overlay.ts`: `useScrollLock` (one counter for the page, so overlays can't undo each other), `useEscape`, `useFocusReturn`. Don't set `document.body.style.overflow` directly.
- **Customer feedback is real only.** The home page's feedback (Admin > Feedback, table `testimonials`) shows customers' own words, added by the owner with their permission. Never seed, invent or "fill in" testimonials, even as placeholders in the database; preview designs with clearly labelled sample text in a temporary page and delete it.
- **Languages**: the public site is English and Bahasa Melayu (`src/lib/i18n/`). `en.ts` is the source and `ms.ts` is typed against it. Server components call `getDictionary()`, client components `useI18n()`. Admin stays English, and the WhatsApp messages stay in the owner's Malay template.
- **Search engines and link previews** (DESIGN.md, Revision 24): the site's address is `SITE_URL` in `src/lib/site.ts` (`NEXT_PUBLIC_SITE_URL`, else Vercel's production address, else localhost). It feeds `metadataBase`, `app/robots.ts` and `app/sitemap.ts`. A design's page sets its own Open Graph photo; other pages use `public/og-default.jpg`.
- **Content-Security-Policy** (`next.config.ts`, DESIGN.md Revision 25): pages may load only from the site itself and `https://*.supabase.co`. Adding an outside service (analytics, an embedded map, a font CDN, a chat widget) means adding its origin to the matching directive, or the browser silently blocks it. Look for "Refused to" in the console.
- **Previous / next design** (`DesignStepper`, DESIGN.md Revision 26): `main nav[aria-label^="Browse"]`, with the arrows found by `a[aria-keyshortcuts=ArrowLeft|ArrowRight]` and the counter in `p span[aria-hidden]`.
  - It steps through the list in the address (`?from=<category|all>&q=`; `lib/catalogue.ts` is the one filter rule, shared with the catalogue), otherwise the design's series.
  - Steps replace the history entry. Presses during a step are queued, so in tests wait for `:active-view-transition` and `html[data-navigating]` to clear before reading the page.
  - Catalogue card links end in `?from=…`, so compare `a.pathname`, not `href`.
- **Jersey Guide data** (DESIGN.md, Revision 27): prices, fabrics, collars and size charts come from `getGuide()` (`lib/data.ts`), edited in Admin > Jersey Guide. Until `supabase/migrations/2026-12-23-jersey-guide.sql` has run, each part falls back to the built-in copy in `lib/guide.ts`; keep that fallback when changing the guide. The price list is `#prices`, the first section.
- **Categories for visitors:** use `getStockedCategories()` (only those with designs showing), not `getCategories()`, for anything a visitor can click. Admin uses the full list.
- **Accessibility basics:** every public page starts with a skip link to `main#main`. Scan with axe-core (WCAG 2.2 A/AA) on desktop and phone with reduced motion on, so nothing is caught mid-animation. A button's `aria-label` must contain its visible text (label in name).
- **Design history**: `DESIGN.md`, newest revision first. Read the top revisions before changing what visitors see.
- **Dev server quirk**: running `npm run build` while `next dev` is running can leave dev serving stale CSS. Prefer `npx tsc --noEmit` and `npx eslint` while dev runs.
