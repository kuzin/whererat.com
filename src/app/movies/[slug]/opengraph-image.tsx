import { renderTitleCard } from "@/lib/og/cards";
import { getTitleShare } from "@/lib/title-share";

export const alt = "Poster, title and number of sightings on WhereRat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const share = await getTitleShare((await params).slug);
  if (!share) return new Response("Not found", { status: 404 });
  return renderTitleCard(share);
}
