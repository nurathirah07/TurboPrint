"use client";

import { useSearchParams } from "next/navigation";
import { WhatsAppIcon } from "@/components/icons";
import { parseChoice } from "@/lib/guide";
import { useI18n } from "@/lib/i18n/client";
import { ms } from "@/lib/i18n/ms";
import { orderMessage, whatsappLink } from "@/lib/utils";

/**
 * WhatsApp button at the end of the guide. Its message names the chart the visitor was
 * looking at, read from the address the size chart keeps up to date.
 */
export function AskAboutSizes({ whatsappNumber, brandName }: { whatsappNumber: string | null; brandName: string }) {
  const params = useSearchParams();
  const { t } = useI18n();
  const { cut, age } = parseChoice({ cut: params.get("cut"), age: params.get("age") });
  const href = whatsappLink(
    whatsappNumber,
    // The message is in the owner's Malay template, so the chart is named in Malay too
    orderMessage(`Hi ${brandName}! Saya ada soalan tentang saiz baju (${ms.guide.cuts[cut]}, ${ms.guide.ages[age]}).`),
  );
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp min-h-14 text-base">
      <WhatsAppIcon className="h-5 w-5" /> {t.guide.askOnWhatsApp}
    </a>
  );
}
