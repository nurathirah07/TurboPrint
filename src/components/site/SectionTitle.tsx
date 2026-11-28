/**
 * Section heading in the display font, with an optional one-line intro beside or under it.
 * The heading is "printed" in as it scrolls into view, and the intro rises after it (see .reveal-wipe / .reveal).
 */
export function SectionTitle({ title, intro, id }: { title: string; intro?: string; id?: string }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
      <h2 id={id} className="text-h1 reveal-wipe max-w-[18ch]">{title}</h2>
      {intro && <p className="reveal max-w-[44ch] text-fg-muted">{intro}</p>}
    </div>
  );
}
