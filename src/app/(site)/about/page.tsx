import type { Metadata } from "next";
import { AboutView } from "@/components/site/AboutView";
import { PageTransition } from "@/components/site/PageTransition";
import { topLevel } from "@/lib/categories";
import { getMedia, getSettings, getStockedCategories } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).meta.about, alternates: { canonical: "/about" } };
}

export default async function AboutPage() {
  // "What we make" lists only categories with designs showing (DESIGN.md, Revision 25)
  const [settings, team, categories] = await Promise.all([getSettings(), getMedia("team"), getStockedCategories()]);

  return (
    <PageTransition>
      <AboutView settings={settings} team={team} categories={topLevel(categories).map(({ id, name, slug }) => ({ id, name, slug }))} />
    </PageTransition>
  );
}
