import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | TurboPrint Admin" },
  robots: { index: false, follow: false },
};

// Admin pages always read fresh data and the login cookie
export const dynamic = "force-dynamic";

// Admin is in English whichever language the visitor picked on the website (DESIGN.md, Revision 13)
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div lang="en">{children}</div>;
}
