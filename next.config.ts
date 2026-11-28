import type { NextConfig } from "next";

/**
 * What pages may load, and from where (DESIGN.md, Revision 25). Everything comes from the site
 * itself, except Supabase: Admin uploads photos straight to it, and shows them from it. Next.js
 * puts small bootstrap scripts and styles inline, hence 'unsafe-inline'. The dev server also needs
 * 'unsafe-eval' and its live-reload connection. No other site may frame these pages.
 */
const dev = process.env.NODE_ENV !== "production";
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${dev ? " ws: wss:" : ""}`,
  "media-src 'self' https://*.supabase.co",
  "frame-src 'none'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Don't announce the framework in every response
  poweredByHeader: false,
  // Basic protection on every page: no framing by other sites (clickjacking), no guessing file types,
  // only the site's own address sent to other sites, and no camera, microphone or location access
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
        ],
      },
    ];
  },
  // Development only: lets a phone on the same Wi-Fi open the dev site at http://<this PC's address>:3000.
  // Without it the page shows but its buttons don't work (Next.js blocks the scripts' live connection).
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    // Set NEXT_IMAGE_UNOPTIMIZED=1 to skip image optimisation (e.g. local testing)
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === "1",
    // Product photos are served from Supabase Storage
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
    // 75 = default; 90 = the HD background images (hero waves, footer glow)
    qualities: [75, 90],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
