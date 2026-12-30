/**
 * TMDB (themoviedb.org): first choice for covers, header art, plots, taglines, cast and
 * original release years. Needs `TMDB_READ_ACCESS_TOKEN`.
 */
const TMDB_API = "https://api.themoviedb.org/3";
const TMDB_IMAGES = "https://image.tmdb.org/t/p";

/** The header is about 1200 CSS px wide, so anything narrower than this looks soft on a sharp screen. */
const MIN_HEADER_WIDTH = 1920;
const TOP_BILLED = 6;

type TmdbImage = {
  file_path?: string | null;
  width?: number;
  height?: number;
  vote_average?: number;
  vote_count?: number;
  iso_639_1?: string | null;
};

type TmdbVideo = { key?: string; site?: string; type?: string; official?: boolean };
type TmdbPerson = { name?: string; job?: string };

type TmdbDetails = {
  poster_path?: string | null;
  backdrop_path?: string | null;
  tagline?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  number_of_episodes?: number;
  created_by?: TmdbPerson[];
  images?: { backdrops?: TmdbImage[]; posters?: TmdbImage[] };
  videos?: { results?: TmdbVideo[] };
  credits?: { cast?: TmdbPerson[]; crew?: TmdbPerson[] };
};

export type TmdbTitle = {
  posterUrl?: string;
  backdropUrl?: string;
  tagline?: string;
  overview?: string;
  releaseYear?: number;
  runtimeMinutes?: number;
  episodeCount?: number;
  /** Directors of a movie, or the creators of a series. */
  director?: string;
  cast?: string;
  youtubeTrailerKey?: string;
};

/**
 * "failed" is kept apart from "not-found" so a TMDB outage never makes a sync
 * replace good TMDB art and text with the weaker fallback sources.
 */
export type TmdbResult =
  | { status: "ok"; title: TmdbTitle }
  | { status: "not-configured" | "not-found" | "failed" };

function tmdbToken(): string | undefined {
  return (
    process.env.TMDB_READ_ACCESS_TOKEN?.trim() ||
    process.env.TMDB_API_READ_ACCESS_TOKEN?.trim() ||
    process.env.TMDB_BEARER_TOKEN?.trim() ||
    undefined
  );
}

const imageUrl = (size: "w780" | "original", path: string | null | undefined) =>
  path ? `${TMDB_IMAGES}/${size}${path}` : undefined;

/** Pull a few votes toward the middle, so one 10/10 vote doesn't beat a well-liked image. */
const score = ({ vote_average = 0, vote_count = 0 }: TmdbImage) => (vote_average * vote_count + 5 * 3) / (vote_count + 3);

/**
 * Header art. TMDB's own pick is the best-known image of the film and usually crops well, so it wins
 * if it is wide enough to stay sharp. The page prints the title on top, so the next choice is the
 * best-liked wide art without lettering (TMDB leaves its language empty), then the widest there is.
 */
export function pickBackdropPath({ images, backdrop_path }: TmdbDetails): string | undefined {
  const usable = (images?.backdrops ?? []).filter((b) => b.file_path);
  const clean = usable.filter((b) => !b.iso_639_1 && (b.width ?? 0) >= MIN_HEADER_WIDTH);
  const own = clean.find((b) => b.file_path === backdrop_path);
  const best = clean.sort((a, b) => score(b) - score(a) || (b.width ?? 0) - (a.width ?? 0))[0];
  const widest = usable.sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0];
  return own?.file_path ?? best?.file_path ?? backdrop_path ?? widest?.file_path ?? undefined;
}

/** Official trailer, then any trailer, then an official teaser, then whatever is on YouTube. */
function pickTrailerKey(videos: TmdbVideo[]): string | undefined {
  const youtube = videos.filter((v) => v.site === "YouTube" && v.key);
  return (
    youtube.find((v) => v.type === "Trailer" && v.official) ??
    youtube.find((v) => v.type === "Trailer") ??
    youtube.find((v) => v.type === "Teaser" && v.official) ??
    youtube[0]
  )?.key;
}

const names = (people: TmdbPerson[] = []) =>
  [...new Set(people.map((p) => p.name?.trim()).filter(Boolean))].join(", ") || undefined;

function toTitle(details: TmdbDetails): TmdbTitle {
  const directors = details.credits?.crew?.filter((p) => p.job === "Director");
  return {
    posterUrl: imageUrl("w780", details.poster_path),
    backdropUrl: imageUrl("original", pickBackdropPath(details)),
    tagline: details.tagline?.trim() || undefined,
    overview: details.overview?.trim() || undefined,
    releaseYear: Number.parseInt(details.release_date || details.first_air_date || "", 10) || undefined,
    runtimeMinutes: details.runtime || undefined,
    episodeCount: details.number_of_episodes || undefined,
    director: names(details.created_by) ?? names(directors),
    cast: names(details.credits?.cast?.slice(0, TOP_BILLED)),
    youtubeTrailerKey: pickTrailerKey(details.videos?.results ?? []),
  };
}

/** Everything we use from TMDB for one IMDb title. Never throws. */
export async function fetchTmdbTitle(
  imdbId: string,
  { fresh = false }: { fresh?: boolean } = {},
): Promise<TmdbResult> {
  const token = tmdbToken();
  if (!token) return { status: "not-configured" };

  const get = async <T,>(path: string, params: Record<string, string>): Promise<T> => {
    const url = new URL(`${TMDB_API}${path}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const res = await fetch(url, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 86400 } }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  };

  try {
    const found = await get<Record<"movie_results" | "tv_results", { id: number }[] | undefined>>(
      `/find/${encodeURIComponent(imdbId)}`,
      { external_source: "imdb_id" },
    );
    const movie = found.movie_results?.[0];
    const match = movie ?? found.tv_results?.[0];
    if (!match) return { status: "not-found" };

    const details = await get<TmdbDetails>(`/${movie ? "movie" : "tv"}/${match.id}`, {
      language: "en-US",
      append_to_response: "images,videos,credits",
      include_image_language: "en,null",
    });
    return { status: "ok", title: toTitle(details) };
  } catch (error) {
    console.warn(`[tmdb] ${imdbId}: ${error instanceof Error ? error.message : String(error)}`);
    return { status: "failed" };
  }
}
