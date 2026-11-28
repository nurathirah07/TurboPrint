"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";

/**
 * Round WhatsApp button, bottom-right. It waits until the visitor has scrolled past the first
 * screen (the hero already has WhatsApp buttons), then rises in. On mouse devices a
 * "Chat with us" label slides out on hover. Hidden on product pages, which have their own order bar.
 */
export function FloatingWhatsApp({ href }: { href: string }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = window.scrollY > window.innerHeight * 0.6;
      setShown((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  if (pathname.startsWith("/products/")) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.floating.label}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
      className={`group fixed right-6 bottom-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-fg shadow-[0_8px_24px_-8px_rgb(11_13_20/0.35)] transition-[translate,scale,opacity,background-color] hover:bg-[#4be283] ${
        shown ? "translate-y-0 scale-100 opacity-100 duration-200 ease-enter" : "pointer-events-none translate-y-4 scale-90 opacity-0 duration-150 ease-exit"
      }`}
    >
      <WhatsAppIcon className="h-7 w-7" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-full mr-3 translate-x-2 rounded-full bg-fg px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-white opacity-0 transition-[opacity,translate] duration-200 ease-enter group-hover:translate-x-0 group-hover:opacity-100"
      >
        {t.floating.hint}
      </span>
    </a>
  );
}
