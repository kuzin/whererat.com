/**
 * TMDB (themoviedb.org): first choice for covers, header art, plots, taglines, cast and original
 * release years, and the only source of reviews, related titles, photos and videos.
 * Needs `TMDB_READ_ACCESS_TOKEN`.
 */
import { hasCoarseLanguage } from "@/lib/coarse-language";
import { decodeEntities } from "@/lib/html-entities";
import { tmdbImageUrl, type TmdbImageSize } from "@/lib/tmdb-image";
import type { TitleImage, TitleReview, TitleVideo, RelatedTitle } from "@/lib/whererat";

const TMDB_API = "https://api.themoviedb.org/3";

/** The header is about 1200 CSS px wide, so anything narrower than this looks soft on a sharp screen. */
const MIN_HEADER_WIDTH = 1920;
const TOP_BILLED = 6;
const MAX_REVIEWS = 20;
/** Shorter than this is "Awesome!", not a review. */
const MIN_REVIEW_LENGTH = 40;
const MAX_RELATED = 12;
const MAX_VIDEOS = 9;
const MAX_IMAGES = 24;
/** Best first. Types that aren't listed come last. */
const VIDEO_TYPES = ["Trailer", "Teaser", "Clip", "Featurette", "Behind the Scenes"];

type TmdbImage = {
  file_path?: string | null;
  width?: number;
  height?: number;
  vote_average?: number;
  vote_count?: number;
  iso_639_1?: string | null;
};

type TmdbVideo = { key?: string; name?: string; site?: string; type?: string; official?: boolean };
type TmdbPerson = { name?: string; job?: string };

type TmdbReview = {
  id?: string;
  author?: string;
  author_details?: { rating?: number | null };
  content?: string;
  created_at?: string;
};

type TmdbRecommendation = {
  id?: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  vote_average?: number;
};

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
  reviews?: { results?: TmdbReview[] };
  recommendations?: { results?: TmdbRecommendation[] };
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
  reviews: TitleReview[];
  related: RelatedTitle[];
  /** Without the trailer, which has its own place on the page. */
  videos: TitleVideo[];
  /** Without the header picture. */
  images: TitleImage[];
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

const imageUrl = (size: TmdbImageSize, path: string | null | undefined) =>
  path ? tmdbImageUrl(path, size) : undefined;

const yearOf = (date: string | undefined) => Number.parseInt(date ?? "", 10) || undefined;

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

/**
 * Reviews arrive as loose Markdown with some HTML in it. The page shows plain text, so a
 * "full review at https://…" sentence goes too: its address couldn't be clicked.
 */
function plainText(content: string): string {
  const text = content
    .replace(/<(?:br|\/p)\b[^>]*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(?:^|(?<=[.!?…]\s+))[^.!?…\n]{0,160}https?:\/\/\S+|https?:\/\/\S+/gm, "")
    .replace(/\\/g, "")
    .replace(/[-_=~*]{4,}/g, " ")
    .replace(/\*{1,3}|~~|(?<!\w)_{1,3}|_{1,3}(?!\w)|^\s*(?:#{1,6}|>)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return decodeEntities(text);
}

const mentionsRodent = (text: string) =>
  /\b(rats?|ratty|rat-like|rat-proof|ratcatcher|mice|mouse|rodents?|gerbils?|hamsters?|squirrels?|voles?|beavers?|marmots?|guinea\s+pigs?|murine|vermin)\b/i.test(text);

function toReviews(reviews: TmdbReview[] = []): TitleReview[] {
  return reviews
    .flatMap((review) => {
      const raw = review.content ?? "";
      const text = plainText(raw);
      // The raw text too, because "f**k" loses its stars as Markdown.
      if (!review.id || text.length < MIN_REVIEW_LENGTH || hasCoarseLanguage(`${raw}\n${text}`)) return [];
      return {
        id: review.id,
        author: review.author?.trim() || "Anonymous",
        summary: "",
        text,
        rating: review.author_details?.rating || undefined,
        date: review.created_at?.slice(0, 10) ?? "",
        mentionsRat: mentionsRodent(text),
      };
    })
    .slice(0, MAX_REVIEWS);
}

function toRelated(titles: TmdbRecommendation[] = []): RelatedTitle[] {
  return titles
    .flatMap(({ id, media_type, title, name, release_date, first_air_date, poster_path, vote_average }) => {
      const label = title ?? name;
      if (!id || !label) return [];
      return {
        id: String(id),
        title: label,
        year: yearOf(release_date || first_air_date),
        posterUrl: imageUrl("w342", poster_path),
        rating: vote_average || undefined,
        url: `https://www.themoviedb.org/${media_type === "tv" ? "tv" : "movie"}/${id}`,
      };
    })
    .slice(0, MAX_RELATED);
}

function toVideos(videos: TmdbVideo[] = [], trailerKey: string | undefined): TitleVideo[] {
  const rank = ({ type = "", official }: TmdbVideo) =>
    (VIDEO_TYPES.includes(type) ? VIDEO_TYPES.indexOf(type) : VIDEO_TYPES.length) * 2 + (official ? 0 : 1);
  return videos
    .filter((v) => v.site === "YouTube" && v.key && v.key !== trailerKey)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_VIDEOS)
    .map((v) => ({
      id: v.key!,
      name: v.name?.trim() || "Video",
      contentType: v.type,
      thumbnailUrl: `https://img.youtube.com/vi/${v.key}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${v.key}`,
    }));
}

/** Art without lettering, best liked first. */
function toImages(images: TmdbImage[] = [], headerPath: string | undefined): TitleImage[] {
  return images
    .filter((image) => image.file_path && !image.iso_639_1 && image.file_path !== headerPath)
    .sort((a, b) => score(b) - score(a))
    .slice(0, MAX_IMAGES)
    .map(({ file_path, width, height }) => ({
      id: file_path!,
      url: tmdbImageUrl(file_path!, "original"),
      width,
      height,
    }));
}

const names = (people: TmdbPerson[] = []) =>
  [...new Set(people.map((p) => p.name?.trim()).filter(Boolean))].join(", ") || undefined;

function toTitle(details: TmdbDetails): TmdbTitle {
  const directors = details.credits?.crew?.filter((p) => p.job === "Director");
  const headerPath = pickBackdropPath(details);
  const youtubeTrailerKey = pickTrailerKey(details.videos?.results ?? []);
  return {
    posterUrl: imageUrl("w780", details.poster_path),
    backdropUrl: imageUrl("original", headerPath),
    tagline: details.tagline?.trim() || undefined,
    overview: details.overview?.trim() || undefined,
    releaseYear: yearOf(details.release_date || details.first_air_date),
    runtimeMinutes: details.runtime || undefined,
    episodeCount: details.number_of_episodes || undefined,
    director: names(details.created_by) ?? names(directors),
    cast: names(details.credits?.cast?.slice(0, TOP_BILLED)),
    youtubeTrailerKey,
    reviews: toReviews(details.reviews?.results),
    related: toRelated(details.recommendations?.results),
    videos: toVideos(details.videos?.results, youtubeTrailerKey),
    images: toImages(details.images?.backdrops, headerPath),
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
      append_to_response: "images,videos,credits,reviews,recommendations",
      include_image_language: "en,null",
    });
    return { status: "ok", title: toTitle(details) };
  } catch (error) {
    console.warn(`[tmdb] ${imdbId}: ${error instanceof Error ? error.message : String(error)}`);
    return { status: "failed" };
  }
}
