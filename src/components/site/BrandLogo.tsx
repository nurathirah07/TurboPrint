import Image from "next/image";
import logo from "../../../public/assets/images/logo turboprint.jpg";

/**
 * The TurboPrint "TP" mark, cropped to a circle. The square artwork has busy corners,
 * so it's zoomed in slightly to keep the monogram as the focus of the circle.
 * Decorative by default (alt=""): the link or text around it carries the name.
 */
export function BrandLogo({ size, className = "", alt = "" }: { size: number; className?: string; alt?: string }) {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: size }}
    >
      <Image src={logo} alt={alt} fill sizes={`${size * 2}px`} quality={90} className="scale-[1.18] object-cover" />
    </span>
  );
}
