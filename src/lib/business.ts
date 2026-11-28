/**
 * Where TurboPrint is (DESIGN.md, Revision 14). The same in every language: it's an address.
 * Shown in the footer, linking to Google Maps; the About page names the town.
 */
export const ADDRESS_LINES = ["320-B, Jalan Permint Jaya,", "21080 Chendering,", "Kuala Terengganu, Terengganu"];

/** The same address in its parts, for search engines (schema.org PostalAddress) */
export const POSTAL_ADDRESS = {
  streetAddress: "320-B, Jalan Permint Jaya, Chendering",
  postalCode: "21080",
  addressLocality: "Kuala Terengganu",
  addressRegion: "Terengganu",
  addressCountry: "MY",
};

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS_LINES.join(" "))}`;
