/**
 * The website's own address, for search engines and link previews (sitemap, robots.txt, Open Graph).
 * Set NEXT_PUBLIC_SITE_URL (e.g. https://www.example.com) once the domain is decided. Until then, on
 * Vercel the project's production address is used, and locally http://localhost:3000.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/+$/, "");

/** The picture a shared link shows when the page has none of its own (1200 × 630, the home hero) */
export const SHARE_IMAGE = { url: "/og-default.jpg", width: 1200, height: 630 };
