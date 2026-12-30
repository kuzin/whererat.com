import { upsizeAmazonPosterUrl } from "@/lib/amazon-poster-url";
import type { Movie } from "@/lib/whererat";
import {
  buildPaletteFromAccent,
  deriveDarkMoviePagePalette,
  extractMoviePagePalette,
  type MoviePagePalette,
} from "@/lib/movie-page-palette";
import { fetchTmdbTitle } from "@/lib/tmdb";

export type MoviePageVisuals = {
  bannerUrl: string;
  /** False when there is no header art and this is only the poster or a placeholder. */
  bannerIsWidescreen: boolean;
  palette: MoviePagePalette | null;
  paletteDark: MoviePagePalette | null;
  syncedPalette: MoviePagePalette | null;
  syncedPaletteDark: MoviePagePalette | null;
  usingManualPalette: boolean;
  usingManualPaletteDark: boolean;
  usingOverrideAccent: boolean;
};

function parseManualPalette(movie: Movie): { palette: MoviePagePalette | null; usingOverrideAccent: boolean } {
  // Check overrideAccent first
  const overrideAccent = typeof movie.metadata.overrideAccent === "string" ? movie.metadata.overrideAccent : undefined;
  if (overrideAccent) {
    const palette = buildPaletteFromAccent(overrideAccent);
    if (palette) return { palette, usingOverrideAccent: true };
  }
  // Fall back to pagePalette
  const raw = movie.metadata.pagePalette;
  return { palette: parsePaletteObject(raw), usingOverrideAccent: false };
}

function parseManualDarkPalette(movie: Movie): MoviePagePalette | null {
  const raw = movie.metadata.pagePaletteDark;
  return parsePaletteObject(raw);
}

function parsePaletteObject(raw: unknown): MoviePagePalette | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const hex = /^#?[0-9a-fA-F]{6}$/;
  const normalize = (v: unknown): string | null => {
    if (typeof v !== "string" || !hex.test(v.trim())) return null;
    const t = v.trim();
    return t.startsWith("#") ? t.toLowerCase() : `#${t.toLowerCase()}`;
  };
  const wash = normalize(obj.wash);
  const columnWash = normalize(obj.columnWash);
  const accent = normalize(obj.accent);
  const heroBloom = normalize(obj.heroBloom);
  if (!wash || !columnWash || !accent || !heroBloom) return null;
  return { wash, columnWash, accent, heroBloom };
}

export async function getSyncedMoviePageVisuals(movie: Movie): Promise<{
  bannerUrl: string;
  bannerIsWidescreen: boolean;
  palette: MoviePagePalette | null;
  paletteDark: MoviePagePalette | null;
}> {
  // Saved by the sync, or chosen by a moderator. Only a title that was never synced asks TMDB here.
  const stored = movie.metadata.syncedHeaderBannerUrl;
  const saved = typeof stored === "string" && stored ? stored : undefined;
  const live = saved ? undefined : await fetchTmdbTitle(movie.externalIds.imdb);
  const headerArt = saved ?? (live?.status === "ok" ? live.title.backdropUrl : undefined);
  const posterCandidate = upsizeAmazonPosterUrl(movie.posterUrl);
  const movieTitlePlaceholder = `https://placehold.co/1200x600/292524/fef3c7/png?text=${encodeURIComponent(movie.title)}`;

  const bannerUrl =
    headerArt ||
    posterCandidate ||
    movieTitlePlaceholder;
  const bannerIsWidescreen = Boolean(headerArt);

  // Use palette cached during last sync if available (avoids per-request sharp processing)
  const cachedPalette = parsePaletteObject(movie.metadata.syncedPalette);
  const cachedPaletteDark = cachedPalette
    ? (parsePaletteObject(movie.metadata.syncedPaletteDark) ?? deriveDarkMoviePagePalette(cachedPalette))
    : null;
  if (cachedPalette) {
    return { bannerUrl, bannerIsWidescreen, palette: cachedPalette, paletteDark: cachedPaletteDark };
  }

  // Try each distinct source once, in order: the banner often IS the poster, and a failed
  // fetch can cost up to 14 s, so never retry the same URL.
  let palette: MoviePagePalette | null = null;
  for (const url of new Set([bannerUrl, posterCandidate, movie.posterUrl].filter(Boolean))) {
    palette = await extractMoviePagePalette(url);
    if (palette) break;
  }
  const paletteDark = palette ? deriveDarkMoviePagePalette(palette) : null;

  return { bannerUrl, bannerIsWidescreen, palette, paletteDark };
}

export async function getMoviePageVisuals(movie: Movie): Promise<MoviePageVisuals> {
  const synced = await getSyncedMoviePageVisuals(movie);
  const { palette: manualPalette, usingOverrideAccent } = parseManualPalette(movie);
  const manualPaletteDark = parseManualDarkPalette(movie);

  return {
    bannerUrl: synced.bannerUrl,
    bannerIsWidescreen: synced.bannerIsWidescreen,
    palette: manualPalette ?? synced.palette,
    paletteDark: manualPaletteDark ?? synced.paletteDark,
    syncedPalette: synced.palette,
    syncedPaletteDark: synced.paletteDark,
    usingManualPalette: Boolean(manualPalette),
    usingManualPaletteDark: Boolean(manualPaletteDark),
    usingOverrideAccent,
  };
}

/**
 * Just the page palettes, for list views. Identical result to `getMoviePageVisuals(...)`'s
 * `palette` / `paletteDark`, but when the movie already carries a manual or sync-cached
 * palette it skips the TMDB lookup and image fetch that the full visuals always perform.
 */
export async function getMoviePagePalettes(
  movie: Movie,
): Promise<{ palette: MoviePagePalette | null; paletteDark: MoviePagePalette | null }> {
  const { palette: manual } = parseManualPalette(movie);
  const manualDark = parseManualDarkPalette(movie);
  const cached = parsePaletteObject(movie.metadata.syncedPalette);

  if (cached) {
    const cachedDark = parsePaletteObject(movie.metadata.syncedPaletteDark) ?? deriveDarkMoviePagePalette(cached);
    return { palette: manual ?? cached, paletteDark: manualDark ?? cachedDark };
  }
  if (manual && manualDark) return { palette: manual, paletteDark: manualDark };

  const visuals = await getMoviePageVisuals(movie);
  return { palette: visuals.palette, paletteDark: visuals.paletteDark };
}
