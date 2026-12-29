import type { MetadataRoute } from "next";
import { getCatalogListMovies } from "@/lib/movie-catalog";
import { getMergedSightingsByMovie } from "@/lib/moderation-store";
import { getMoviePath, type Sighting } from "@/lib/whererat";

const BASE_URL = "https://whererat.com";
const STATIC_PATHS = ["", "/news", "/submit", "/about", "/guidelines", "/privacy"];

// Without this the sitemap is prerendered once at build time, so movies added after a
// deploy (approved community titles) would be missing until the next deploy.
export const dynamic = "force-dynamic";

/**
 * When the newest sighting was approved. Google ignores `lastmod` on sites where it isn't
 * trustworthy, so leave it out when unknown, and don't use `movies.updated_at`: the IMDb
 * resync touches that without changing anything a visitor would notice.
 */
function lastSightingAt(sightings: readonly Sighting[] = []): Date | undefined {
  const newest = Math.max(0, ...sightings.map((s) => Date.parse(s.submissionReviewedAtISO ?? "") || 0));
  return newest > 0 ? new Date(newest) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = STATIC_PATHS.map((path) => ({ url: `${BASE_URL}${path}` }));
  try {
    const [movies, sightings] = await Promise.all([getCatalogListMovies(), getMergedSightingsByMovie()]);
    return [
      ...staticRoutes,
      ...movies.map((movie) => ({
        url: `${BASE_URL}${getMoviePath(movie)}`,
        lastModified: lastSightingAt(sightings.get(movie.id)),
      })),
    ];
  } catch {
    // No DB available (e.g. CI build) — serve static routes only.
    return staticRoutes;
  }
}
