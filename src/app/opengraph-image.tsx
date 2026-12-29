import { renderSiteCard } from "@/lib/og/cards";

export const alt = "WhereRat: an obsessive guide to rats on film.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderSiteCard();
}
