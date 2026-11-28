import { bindings, defineConfig, defineWorker } from "cf/config";

// One Worker, deployed by Workers Builds on every push (`npm run deploy:vinext`). No cache Worker
// and no R2 bucket: the site has no ISR or "use cache" and renders every public page per request,
// so the Workers Response Store had nothing to keep (removed 2026-11-28; see vite.config.ts).
export default defineConfig({
  worker: defineWorker({
    name: "turboprint",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-28",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
  }),
});
