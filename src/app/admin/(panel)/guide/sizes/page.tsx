import { GuideSetupAlert } from "@/components/admin/GuideTabs";
import { SizeChartEditor, type ChartData } from "@/components/admin/SizeChartEditor";
import { requireAdmin } from "@/lib/auth";
import { AGES, CUTS, SIZE_CHARTS, type SizeRow } from "@/lib/guide";

export const metadata = { title: "Jersey Guide: size charts" };

export default async function GuideSizesPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("size_charts").select("cut, age, rows, image_path, updated_at");
  if (error) return <GuideSetupAlert />;

  const saved = (data ?? []) as { cut: string; age: string; rows: SizeRow[]; image_path: string | null; updated_at: string }[];
  // Six charts: the saved copy where there is one, else the built-in numbers
  const charts: ChartData[] = CUTS.flatMap((c) =>
    AGES.map((a) => {
      const row = saved.find((r) => r.cut === c.id && r.age === a.id);
      return {
        cut: c.id,
        age: a.id,
        rows: row?.rows ?? SIZE_CHARTS[c.id][a.id],
        image_path: row?.image_path ?? null,
        custom: !!row,
        version: row?.updated_at ?? "original",
      };
    }),
  );

  return <SizeChartEditor charts={charts} />;
}
