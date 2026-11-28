export type Category = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  /** The category this one sits under (one level deep, e.g. Jerseys > Sport Series). Null or missing = top level. */
  parent_id?: string | null;
  /** Name in Bahasa Melayu (Admin); the website falls back to `name` when it's empty */
  name_ms?: string | null;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  description: string | null;
  price: number | null;
  badge: string | null;
  sizes: string | null;
  images: string[];
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  /** Bahasa Melayu versions (Admin); the website falls back to the English when empty */
  description_ms?: string | null;
  badge_ms?: string | null;
  category?: Pick<Category, "id" | "name" | "slug" | "parent_id" | "name_ms"> | null;
};

export type Settings = {
  brand_name: string;
  tagline: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  about: string | null;
  /** Short facts under the home page hero, one per line (up to 4). */
  highlights: string | null;
  whatsapp_number: string | null;
  whatsapp_message: string | null;
  facebook_url: string | null;
  /** Bahasa Melayu versions (Admin > Settings); the website falls back to the English when empty */
  tagline_ms?: string | null;
  hero_title_ms?: string | null;
  hero_subtitle_ms?: string | null;
  about_ms?: string | null;
  highlights_ms?: string | null;
};

/** The owner's text fields that have a Bahasa Melayu version */
export const LOCALIZED_SETTINGS = ["tagline", "hero_title", "hero_subtitle", "about", "highlights"] as const;

export const DEFAULT_SETTINGS: Settings = {
  brand_name: "TurboPrint",
  tagline: "Custom jerseys, built for speed.",
  hero_title: "Gear up. Stand out.",
  hero_subtitle: "Custom sublimation jerseys and team merch, designed and printed by TurboPrint.",
  about: null,
  highlights: "Full sublimation print\nTeam & bulk orders\nName + number printing\nOrder via WhatsApp",
  // Used until a different number is saved in Admin > Settings
  whatsapp_number: "012-303 2464",
  whatsapp_message: "Hi TurboPrint! Saya nak bertanya berkenaan produk anda (from website).",
  // Used until a different link is saved in Admin > Settings
  facebook_url: "https://www.facebook.com/share/1Hzmg4cNcu/",
};

/** The same defaults in Bahasa Melayu, for a Malay page when the owner hasn't filled a field in at all */
export const DEFAULT_SETTINGS_MS: Pick<Settings, (typeof LOCALIZED_SETTINGS)[number]> = {
  tagline: "Jersi khas, dibina untuk kelajuan.",
  hero_title: "Bersedia. Menyerlah.",
  hero_subtitle: "Jersi sublimasi tempahan khas dan barangan pasukan, direka dan dicetak oleh TurboPrint.",
  about: null,
  highlights: "Cetakan sublimasi penuh\nTempahan pasukan & pukal\nCetakan nama + nombor\nTempah melalui WhatsApp",
};

/** Just what a product card needs, so less data is sent to the browser. */
export type ProductSummary = Pick<Product, "id" | "slug" | "name" | "images" | "badge" | "category">;

/** A photo shown on the site: customer feedback (home page) or team / on-site (About page). */
export type Media = {
  id: string;
  kind: "feedback" | "team";
  image_path: string;
  title: string | null;
  caption: string | null;
  /** Caption in Bahasa Melayu (Admin > Photos); the website falls back to the English when empty.
      The title is a name (customer or team), so it has no second version. */
  caption_ms?: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
  /** Bahasa Melayu versions (Admin > FAQs); the website falls back to the English when empty */
  question_ms?: string | null;
  answer_ms?: string | null;
  sort_order: number;
  is_active: boolean;
};

/**
 * A customer's feedback in their own words (Admin > Feedback, DESIGN.md, Revision 18). Only real
 * feedback, shown with the customer's permission. Their words are needed in at least one language;
 * the website shows the visitor's language and falls back to the other.
 */
/** The most a customer's words can be, in each language, so they fit on a feedback card (Revision 19) */
export const QUOTE_MAX = 240;

export type Testimonial = {
  id: string;
  /** As the customer agreed to be named, e.g. a first name. A name, so it has no second version. */
  name: string;
  /** Team, school or company, and what they ordered, e.g. "SK Chendering football team · 30 jerseys" */
  detail: string | null;
  detail_ms?: string | null;
  quote: string | null;
  quote_ms?: string | null;
  sort_order: number;
  is_active: boolean;
};

/** A testimonial as the home page shows it: one language, words always present */
export type CustomerQuote = {
  id: string;
  name: string;
  detail: string | null;
  quote: string;
  /** The language the words are in (a fallback can differ from the page's), for screen readers */
  lang: "en" | "ms";
};
