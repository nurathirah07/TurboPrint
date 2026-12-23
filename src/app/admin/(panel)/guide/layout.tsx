import Link from "next/link";
import { GuideTabs } from "@/components/admin/GuideTabs";

/** Admin > Jersey Guide (DESIGN.md, Revision 27): what the public Jersey Guide page shows */
export default function GuideAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Jersey Guide</h1>
      <p className="mt-1 text-sm text-muted">
        Prices, size charts, fabrics and collar types, as the Jersey Guide page shows them.{" "}
        <Link href="/guide" target="_blank" className="font-medium text-cyan hover:underline">
          View the page ↗
        </Link>
      </p>
      <GuideTabs />
      <div className="mt-8">{children}</div>
    </div>
  );
}
