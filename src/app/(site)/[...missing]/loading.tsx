/**
 * Deliberately empty. With a loading boundary, the website starts sending the page (header and
 * footer included) before page.tsx says "not found", so Next shows the website's own not-found page
 * inside the site instead of the bare root one. Next marks it noindex for search engines
 * (DESIGN.md, Revision 16).
 */
export default function Loading() {
  return <div className="min-h-[60vh]" />;
}
