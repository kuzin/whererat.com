/**
 * Ask Amazon's image host (IMDb / OMDb posters) for the whole poster at 1000px wide. The address
 * carries its own size and crop ("._V1_QL75_UX380_CR0,5,380,562_.jpg"); widening it without dropping
 * the crop would return one enlarged corner.
 */
export function upsizeAmazonPosterUrl(url: string): string {
  if (!url.includes("media-amazon.com")) return url;
  return url.replace(/\._V1_[^/]*\.(jpg|jpeg|png|webp)$/i, "._V1_UX1000.$1");
}
