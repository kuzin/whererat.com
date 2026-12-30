import { decodeEntities } from "@/lib/html-entities";
import { isOffline } from "@/lib/offline";
import { updateMovieOverride } from "@/lib/movie-edit-store";
import { getCatalogMovies } from "@/lib/movie-catalog";
import { fetchTmdbTitle, type TmdbResult, type TmdbTitle } from "@/lib/tmdb";
import { upsizeAmazonPosterUrl } from "@/lib/amazon-poster-url";
import { extractMoviePagePalette, deriveDarkMoviePagePalette } from "@/lib/movie-page-palette";
import type { Movie } from "@/lib/whererat";

// ---------------------------------------------------------------------------
// OMDb
// ---------------------------------------------------------------------------

type OmdbFullDetails = {
  Title: string;
  Year: string;
  Type?: string;
  totalSeasons?: string;
  TotalSeasons?: string;
  Rated?: string;
  Runtime?: string;
  Genre?: string;
  Director?: string;
  Writer?: string;
  Actors?: string;
  Plot?: string;
  Language?: string;
  Country?: string;
  Awards?: string;
  Poster?: string;
  Metascore?: string;
  imdbRating?: string;
  imdbVotes?: string;
  Response: "True" | "False";
};

type OmdbSeasonDetails = {
  Response: "True" | "False";
  Episodes?: Array<{ Episode?: string }>;
};

function omdbStr(val: string | undefined) {
  return val && val !== "N/A" ? val.trim() : undefined;
}

async function fetchOmdbData(
  imdbId: string,
  apiKey: string,
): Promise<OmdbFullDetails | undefined> {
  try {
    const url = new URL("https://www.omdbapi.com/");
    url.searchParams.set("apikey", apiKey);
    url.searchParams.set("i", imdbId);
    url.searchParams.set("plot", "full");
    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as OmdbFullDetails;
    if (json.Response !== "True") return undefined;
    // OMDb sometimes sends names and plots with HTML entities in them.
    return Object.fromEntries(
      Object.entries(json).map(([key, value]) => [key, typeof value === "string" ? decodeEntities(value) : value]),
    ) as OmdbFullDetails;
  } catch {
    return undefined;
  }
}

// Cap per-season lookups so a long-running series doesn't make hundreds of OMDb calls
const MAX_SEASONS_TO_COUNT = 20;

async function fetchOmdbTotalEpisodeCount(params: {
  imdbId: string;
  apiKey: string;
  totalSeasonsRaw?: string;
}): Promise<number | undefined> {
  const totalSeasons = Number.parseInt(params.totalSeasonsRaw ?? "", 10);
  if (!Number.isFinite(totalSeasons) || totalSeasons < 1) return undefined;
  const cappedSeasons = Math.min(MAX_SEASONS_TO_COUNT, totalSeasons);
  let totalEpisodes = 0;

  for (let season = 1; season <= cappedSeasons; season++) {
    try {
      const url = new URL("https://www.omdbapi.com/");
      url.searchParams.set("apikey", params.apiKey);
      url.searchParams.set("i", params.imdbId);
      url.searchParams.set("Season", String(season));
      const res = await fetch(url.toString(), {
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as OmdbSeasonDetails;
      if (json.Response !== "True") continue;
      totalEpisodes += Array.isArray(json.Episodes) ? json.Episodes.length : 0;
    } catch {
      // Ignore season-level errors; keep best-effort total from successful seasons.
    }
  }

  return totalEpisodes > 0 ? totalEpisodes : undefined;
}

// ---------------------------------------------------------------------------
// Combined sync
// ---------------------------------------------------------------------------

/** Every source was down or blocked, so there was nothing to save. */
export class SyncSourcesDownError extends Error {}

export type MovieSync = {
  override: Partial<Movie>;
  tmdb: TmdbResult["status"];
  isSeries: boolean;
};

const splitList = (value: string | undefined) =>
  omdbStr(value)?.split(",").map((item) => item.trim()).filter(Boolean);

/** Leaves out what the sources didn't have, so a sync never blanks a stored value. */
function definedOnly<T extends Record<string, unknown>>(fields: T): Partial<T> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as Partial<T>;
}

/**
 * Collect fresh details for a title without saving them.
 *
 * - TMDB first: cover, header, plot, tagline, cast, original release year. OMDb's covers are 380px
 *   wide, its long plots give endings away, and its years are often the US release.
 * - OMDb: title, genres, credits, certificate, ratings, awards.
 * - TMDB alone: reviews, related titles, photos and videos.
 *
 * Nothing is requested from IMDb: it blocks automated use, and its terms forbid it.
 * Fields a moderator edited (`metadata.manualFields`) are left alone.
 */
export async function buildMovieSync(movie: Movie): Promise<MovieSync | undefined> {
  const imdbId = movie.externalIds.imdb;
  // Hermetic runs (e2e) must not call OMDb / TMDB.
  if (!imdbId || isOffline()) return undefined;

  const apiKey = process.env.OMDB_API_KEY;
  const [omdb, tmdb] = await Promise.all([
    apiKey ? fetchOmdbData(imdbId, apiKey) : undefined,
    fetchTmdbTitle(imdbId, { fresh: true }),
  ]);
  const tmdbUnavailable = tmdb.status === "failed" || tmdb.status === "not-configured";

  // Stamping "synced" now would hide the outage and push the movie to the back of the
  // stale-first order.
  if (!omdb && tmdbUnavailable) {
    throw new SyncSourcesDownError(`Sync for ${imdbId} failed: no source answered`);
  }

  const fromTmdb: Partial<TmdbTitle> = tmdb.status === "ok" ? tmdb.title : {};
  // With TMDB out of reach, a title that already has its data must not drop back to the weaker source.
  const keepTmdbData = tmdbUnavailable && movie.metadata.metadataProvider === "TMDB and OMDb";
  const fallback = <T,>(value: T) => (keepTmdbData ? undefined : value);

  const omdbYear = Number.parseInt(omdb?.Year ?? "", 10) || undefined;
  const totalSeasons = omdbStr(omdb?.totalSeasons ?? omdb?.TotalSeasons);
  const totalEpisodes =
    fromTmdb.episodeCount ??
    (apiKey ? await fetchOmdbTotalEpisodeCount({ imdbId, apiKey, totalSeasonsRaw: totalSeasons }) : undefined);

  const manual = new Set(movie.metadata.manualFields ?? []);
  const hiddenReviews = new Set(movie.metadata.hiddenReviewIds ?? []);

  const fields = definedOnly({
    title: omdbStr(omdb?.Title),
    releaseYear: fromTmdb.releaseYear ?? fallback(omdbYear),
    runtimeMinutes: Number.parseInt(omdb?.Runtime ?? "", 10) || fromTmdb.runtimeMinutes,
    genres: splitList(omdb?.Genre),
    summary: fromTmdb.overview ?? fallback(omdbStr(omdb?.Plot)),
    posterUrl: fromTmdb.posterUrl ?? fallback(omdbStr(omdb?.Poster) && upsizeAmazonPosterUrl(omdb!.Poster!)),
  });
  const details = definedOnly({
    tagline: fromTmdb.tagline,
    cast: fromTmdb.cast ?? fallback(omdbStr(omdb?.Actors)),
    rating: omdbStr(omdb?.Rated),
    director: omdbStr(omdb?.Director) ?? fromTmdb.director,
    writers: omdbStr(omdb?.Writer),
    imdbRating: omdbStr(omdb?.imdbRating),
    imdbVotes: omdbStr(omdb?.imdbVotes),
    metascore: omdbStr(omdb?.Metascore),
    awards: omdbStr(omdb?.Awards),
    originalLanguage: omdbStr(omdb?.Language),
    productionCountries: splitList(omdb?.Country),
    syncedHeaderBannerUrl: fromTmdb.backdropUrl,
  });
  const unedited = <T extends object>(values: T) =>
    Object.fromEntries(Object.entries(values).filter(([key]) => !manual.has(key))) as T;
  const saved = unedited(fields);

  const palette = await extractMoviePagePalette(saved.posterUrl ?? movie.posterUrl).catch(() => null);

  const syncSnapshot: Record<string, unknown> = {
    ...movie.metadata.syncSnapshot,
    ...fields,
    ...details,
    ...definedOnly({ Year: omdb?.Year, Type: omdbStr(omdb?.Type), totalSeasons, totalEpisodes }),
  };

  return {
    tmdb: tmdb.status,
    isSeries: syncSnapshot.Type === "series",
    override: {
      ...saved,
      ...(fromTmdb.backdropUrl && !manual.has("syncedHeaderBannerUrl") ? { backdropUrl: fromTmdb.backdropUrl } : {}),
      metadata: {
        ...movie.metadata,
        ...unedited(details),
        metadataProvider: tmdb.status === "ok" || keepTmdbData ? "TMDB and OMDb" : "OMDb via IMDb ID",
        lastSyncedAt: new Date().toISOString().slice(0, 10),
        syncSnapshot,
        ...definedOnly({
          // An empty list is saved too, so nothing older stays behind.
          imdbReviews: fromTmdb.reviews?.filter((review) => !hiddenReviews.has(review.id)),
          imdbRelated: fromTmdb.related,
          imdbVideos: fromTmdb.videos,
          imdbImages: fromTmdb.images,
          youtubeTrailerKey: fromTmdb.youtubeTrailerKey,
          syncedPalette: palette ?? undefined,
          syncedPaletteDark: palette ? deriveDarkMoviePagePalette(palette) : undefined,
        }),
      },
    },
  };
}

/** Fetch and save. Used by approvals, the nightly job and the "Resync" buttons alike. */
export async function syncMovieFromImdb(movie: Movie): Promise<MovieSync | undefined> {
  const sync = await buildMovieSync(movie);
  if (sync) await updateMovieOverride(movie.id, sync.override);
  return sync;
}

export type ResyncAllCatalogMoviesOptions = {
  /**
   * Stop after roughly this duration. Use on Vercel Hobby (10s function cap) so cron
   * still completes with partial progress; omit for a full synchronous run.
   */
  maxDurationMs?: number;
  /**
   * Rotate iteration order so each shortened run advances through the catalog.
   * Ignored when staleness sorting is active (movies with oldest/missing sync go first).
   */
  rotationSeed?: number;
  /**
   * Number of movies to sync in parallel. Defaults to 1 (sequential).
   * Keep low (2–3) to stay within OMDb rate limits.
   */
  concurrency?: number;
};

function getLastSyncedAt(movie: { metadata: Record<string, unknown> }): number {
  const raw = movie.metadata.lastSyncedAt;
  if (typeof raw !== "string") return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

/** Sort movies so never-synced titles go first, then oldest-synced first. */
function sortByStaleFirst(movies: Movie[]): Movie[] {
  return [...movies].sort((a, b) => getLastSyncedAt(a) - getLastSyncedAt(b));
}

/** Resync catalog titles from TMDB and OMDb (moderation owner action + cron). */
export async function resyncAllCatalogMoviesFromImdb(
  opts?: ResyncAllCatalogMoviesOptions,
): Promise<{
  total: number;
  synced: number;
  errors: number;
  truncated: boolean;
}> {
  const movies = await getCatalogMovies();
  const total = movies.length;

  // Stale-first: movies never synced or synced longest ago go first.
  // Fall back to rotation seed only when all movies have a sync timestamp.
  let order = sortByStaleFirst(movies);
  const allHaveSyncedAt = order.every((m) => getLastSyncedAt(m) > 0);
  if (allHaveSyncedAt) {
    // All caught up — use rotation seed to vary which stale movies we hit
    const seed = opts?.rotationSeed;
    if (typeof seed === "number" && Number.isFinite(seed) && order.length > 0) {
      const rot = ((Math.floor(seed) % order.length) + order.length) % order.length;
      order = [...order.slice(rot), ...order.slice(0, rot)];
    }
  }

  const concurrency = Math.max(1, Math.min(opts?.concurrency ?? 1, 5));
  let synced = 0;
  let errors = 0;
  const deadlineMs = opts?.maxDurationMs;
  const deadline =
    typeof deadlineMs === "number" && Number.isFinite(deadlineMs) && deadlineMs > 0
      ? Date.now() + deadlineMs
      : null;
  let truncated = false;

  for (let i = 0; i < order.length; i += concurrency) {
    if (deadline != null && Date.now() >= deadline) {
      truncated = true;
      break;
    }
    const batch = order.slice(i, i + concurrency);
    const results = await Promise.allSettled(batch.map((movie) => syncMovieFromImdb(movie)));
    for (const result of results) {
      if (result.status === "fulfilled") {
        synced++;
      } else {
        errors++;
      }
    }
  }

  return { total, synced, errors, truncated };
}
