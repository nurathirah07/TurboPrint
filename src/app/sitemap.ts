import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

/** Every public page and every design that is showing, for search engines */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const designs = await getCatalogue();
  const pages = ["", "/catalogue", "/guide", "/about", "/contact"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "/catalogue" || path === "" ? ("weekly" as const) : ("monthly" as const),
    priority: path === "" ? 1 : 0.8,
  }));
  return [
    ...pages,
    ...designs.map((d) => ({ url: `${SITE_URL}/products/${d.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
