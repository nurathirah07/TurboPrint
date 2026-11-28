import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

/**
 * vinext dev only. The site imports some images straight from public/ (the logo, hero figures,
 * footer glow, About and Contact backgrounds), so Next gives them content-hashed addresses.
 * In `vite dev`, vinext asks Vite for such a file's URL, and Vite answers with its path from the
 * project root, "/public/assets/images/…". The image service fetches through Cloudflare's static
 * assets, where the file lives at "/assets/images/…", so it answered 400 and the image never showed.
 * This gives those imports their served address instead. Builds are unaffected: vinext copies
 * imported images to hashed /_next/static/media files there.
 */
function publicImportUrls(): Plugin {
  let publicDir = "";
  return {
    name: "turboprint:public-import-urls",
    apply: "serve",
    enforce: "pre",
    configResolved(config) {
      publicDir = config.publicDir ? path.resolve(config.publicDir) : "";
    },
    load(id) {
      const [file, query = ""] = id.split("?", 2);
      if (!publicDir || !new URLSearchParams(query).has("url")) return null;
      const relative = path.relative(publicDir, path.resolve(file));
      if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;
      const url = "/" + relative.split(path.sep).map(encodeURIComponent).join("/");
      return `export default ${JSON.stringify(url)};`;
    },
  };
}

export default defineConfig({
  plugins: [
    publicImportUrls(),
    // No cache adapter: every public page renders per request (the visitor's language) and the site
    // uses no ISR or "use cache", so there's nothing to store. This also keeps the deploy to one
    // Worker with no R2 bucket (the Workers Response Store needed both).
    vinext({
      prerender: { routes: "*" },
      images: { optimizer: imagesOptimizer() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
