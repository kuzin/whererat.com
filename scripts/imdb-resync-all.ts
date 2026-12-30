/**
 * Refresh every title from TMDB and OMDb (covers, headers, plots, credits, reviews, media).
 * Same pipeline as "Resync all movies" in moderation and `/api/cron/imdb-resync`.
 *
 *   yarn imdb:resync                      save the changes
 *   yarn imdb:resync --dry-run out.json   save nothing; write each title's before and after to a file
 *
 * Needs DATABASE_URL, OMDB_API_KEY and TMDB_READ_ACCESS_TOKEN in `.env.local`.
 */
import "./load-env";
import { writeFile } from "node:fs/promises";
import { closeDbPool } from "@/lib/db";
import { getCatalogMovies } from "@/lib/movie-catalog";
import { buildMovieSync, resyncAllCatalogMoviesFromImdb } from "@/lib/movie-imdb-sync";
import type { Movie } from "@/lib/whererat";

const summarize = (movie: Partial<Movie>) => ({
  title: movie.title,
  releaseYear: movie.releaseYear,
  runtimeMinutes: movie.runtimeMinutes,
  posterUrl: movie.posterUrl,
  headerUrl: movie.metadata?.syncedHeaderBannerUrl,
  summary: movie.summary,
  tagline: movie.metadata?.tagline,
  director: movie.metadata?.director,
  cast: movie.metadata?.cast,
  rating: movie.metadata?.rating,
  reviews: movie.metadata?.imdbReviews?.length ?? 0,
  related: movie.metadata?.imdbRelated?.length ?? 0,
  videos: movie.metadata?.imdbVideos?.length ?? 0,
  images: movie.metadata?.imdbImages?.length ?? 0,
});

async function dryRun(file: string) {
  const report: unknown[] = [];
  for (const movie of await getCatalogMovies()) {
    const sync = await buildMovieSync(movie);
    report.push({
      slug: movie.slug,
      tmdb: sync?.tmdb,
      before: summarize(movie),
      after: summarize({ ...movie, ...sync?.override }),
    });
  }
  await writeFile(file, JSON.stringify(report, null, 2));
  console.log(`Dry run: ${report.length} titles written to ${file}. Nothing was saved.`);
}

async function main() {
  for (const name of ["OMDB_API_KEY", "TMDB_READ_ACCESS_TOKEN"]) {
    if (!process.env[name]?.trim()) console.warn(`${name} is unset, so that source is skipped.`);
  }
  const flag = process.argv.indexOf("--dry-run");
  if (flag !== -1) return dryRun(process.argv[flag + 1] ?? "resync-preview.json");

  const result = await resyncAllCatalogMoviesFromImdb();
  console.log(
    `Sync: total=${result.total} synced=${result.synced} errors=${result.errors} truncated=${result.truncated}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closeDbPool());
