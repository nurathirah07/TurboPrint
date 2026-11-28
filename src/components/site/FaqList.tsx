import type { Faq } from "@/lib/types";

/**
 * FAQ dropdowns. Uses the browser's own <details>/<summary>, so it works with the keyboard
 * and screen readers without extra code. Several can be open at once. The questions rise into
 * place one after another as the page scrolls (.reveal-step, DESIGN.md Revision 21).
 */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <ul className="border-b border-fg/12">
      {faqs.map((f) => (
        <li key={f.id} className="reveal reveal-step border-t border-fg/12">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-semibold transition-colors duration-150 hover:text-primary-text [&::-webkit-details-marker]:hidden">
              {f.question}
              {/* Plus that turns into a cross when open */}
              <span
                aria-hidden="true"
                className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-fg/15 transition-transform duration-250 ease-snap group-open:rotate-45"
              >
                <span className="absolute h-0.5 w-3.5 rounded-full bg-current" />
                <span className="absolute h-3.5 w-0.5 rounded-full bg-current" />
              </span>
            </summary>
            <p className="faq-answer max-w-[65ch] pb-7 leading-relaxed whitespace-pre-line text-fg-muted">{f.answer}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}
