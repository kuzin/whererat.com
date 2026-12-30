/** TMDB serves each picture in set sizes, named in its address. `original` is the full file. */
export type TmdbImageSize = "w342" | "w500" | "w780" | "w1280" | "original";

export const tmdbImageUrl = (path: string, size: TmdbImageSize) => `https://image.tmdb.org/t/p/${size}${path}`;

/** The same picture in another size. Addresses from other hosts come back unchanged. */
export const resizeTmdbImage = (url: string, size: TmdbImageSize) =>
  url.replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)[^/]+/, `$1${size}`);
