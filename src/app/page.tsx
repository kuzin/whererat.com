import Link from "next/link";
import type { Metadata } from "next";
import { getMoviePath, RODENT_TYPE_OPTIONS } from "@/lib/whererat";
import {
  getCatalogGenres,
  getCatalogRodentTypes,
  searchCatalogMovies,
} from "@/lib/movie-catalog";
import {
  getCachedBrowseStats,
  getCachedCatalogListMovies,
  getCachedSightingIndex,
  movieIdsWithRodentType,
  rankMovies,
} from "@/lib/catalog-browse";
import {
  CatalogFilters,
  CatalogPagination,
  CatalogPendingProvider,
  CatalogResultsWrapper,
  type CatalogView,
} from "@/components/layout/catalog-filters";
import { resolveCatalogSort } from "@/lib/catalog-sort";
import { RatMark } from "@/components/ui/rat-mark";
import { EmptyState } from "@/components/ui/empty-state";
import { MoviePoster } from "@/components/movie/movie-poster";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: SearchParams;
}): Promise<Metadata> {
  const params = searchParams ? await searchParams : {};
  const page = parsePage(single(params.page));
  return {
    title: "WhereRat — Rat Sightings in Movies & TV",
    description:
      "An obsessive, spoiler-aware guide to rats on film. Search movies and TV shows to see where the rats appear, or add a sighting.",
    alternates: {
      // Each catalog page is its own page to search engines; filtered views all point home.
      canonical: page > 1 && Object.keys(params).length === 1 ? `/?page=${page}` : "/",
    },
  };
}

function parsePage(value: string | undefined): number {
  const page = parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page >= 1 ? page : 1;
}

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readSeriesYearRange(snapshot: Record<string, unknown> | undefined): string | undefined {
  const raw =
    typeof snapshot?.Year === "string"
      ? snapshot.Year
      : typeof snapshot?.year === "string"
        ? snapshot.year
        : "";
  const cleaned = raw.trim();
  if (!cleaned) return undefined;
  // OMDb commonly returns "2008-2013" for series; normalize to an en dash.
  return cleaned.replace("-", "–");
}

function readSeriesTotalSeasons(snapshot: Record<string, unknown> | undefined): number | undefined {
  const raw = snapshot?.totalSeasons ?? snapshot?.TotalSeasons;
  const n = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

function readSeriesTotalEpisodes(snapshot: Record<string, unknown> | undefined): number | undefined {
  const raw = snapshot?.totalEpisodes ?? snapshot?.TotalEpisodes ?? snapshot?.episodeCount;
  const n = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

export default async function Home({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const PAGE_SIZE = 50;
  const params = searchParams ? await searchParams : {};
  const query = single(params.q) ?? "";
  const genre = single(params.genre) ?? "all";
  const rodentType = single(params.rodent) ?? "all";
  const sort = resolveCatalogSort(single(params.sort), query);
  const view: CatalogView = single(params.view) === "card" ? "card" : "list";
  const currentPage = parsePage(single(params.page));
  // Three cached, independent reads (list-view movie fields, per-movie sighting metrics,
  // site-wide tallies). The catalog already excludes soft-deleted movies.
  const [catalogMovies, sightingIndex, stats] = await Promise.all([
    getCachedCatalogListMovies(),
    getCachedSightingIndex(),
    getCachedBrowseStats(),
  ]);
  const rodentMovieIds =
    rodentType === "all" ? undefined : movieIdsWithRodentType(sightingIndex, rodentType);
  const filteredResults = await searchCatalogMovies({
    query,
    genre,
    rodentMovieIds,
    movies: catalogMovies,
  });
  const sortedMetrics = rankMovies(filteredResults, catalogMovies, sightingIndex, sort);
  const totalResults = sortedMetrics.length;
  const pageOffset = (currentPage - 1) * PAGE_SIZE;
  const pagedMetrics = sortedMetrics.slice(pageOffset, pageOffset + PAGE_SIZE);
  const results = pagedMetrics.map((item) => item.movie);
  const sightingCountByMovie = new Map(
    pagedMetrics.map((item) => [item.movie.id, item.sightingCount]),
  );
  const isSeriesByMovie = new Map(pagedMetrics.map((item) => [item.movie.id, item.isSeries]));
  const catalogFiltersActive =
    query.trim().length > 0 || genre !== "all" || rodentType !== "all";
  const ratsTallied = stats.ratsTallied;
  const availableGenres = await getCatalogGenres(catalogMovies);
  const availableRodentTypes = await getCatalogRodentTypes();

  return (
    <main className="relative flex flex-1 flex-col">
      {/* Tells Google the site's name for search results. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "WhereRat",
            url: "https://whererat.com/",
          }),
        }}
      />
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-x-10 gap-y-6 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pt-14">
          <div className="max-w-2xl sm:pb-9">
            <h1 className="wr-title-hero text-stone-950 dark:text-[#fff8ec]">
              An obsessive guide to rats on film.
            </h1>
            <p className="mt-4 text-base text-stone-600 sm:text-lg dark:text-stone-400">
              {ratsTallied.toLocaleString()} rats catalogued. Still scurrying.
            </p>
          </div>
          {/* Walks along the top edge of the filter card below. */}
          <RatMark pose="creep" size={66} className="-mb-0.5 mr-4 self-end sm:mr-8" />
        </div>
      </section>

      <section
        id="catalog"
        className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div>
          <CatalogPendingProvider>
            <CatalogFilters
              availableGenres={availableGenres}
              availableRodentTypes={availableRodentTypes}
              defaultQuery={query}
              totalResults={totalResults}
              totalCatalog={catalogMovies.length}
            />

            <CatalogResultsWrapper>
              {totalResults > 0 ? (
                view === "card" ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {results.map((movie) => {
                      const sightingCount = sightingCountByMovie.get(movie.id) ?? 0;
                      const accent = (typeof movie.metadata.overrideAccent === 'string' && movie.metadata.overrideAccent) ? movie.metadata.overrideAccent : movie.metadata.pagePalette?.accent ?? null;
                      const accentStyle = accent ? { '--movie-accent': accent } as React.CSSProperties : undefined;
                      return (
                        <Link
                          key={movie.id}
                          href={getMoviePath(movie)}
                          style={accentStyle}
                          className="wr-card group relative overflow-hidden outline-none transition hover:border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_60%,#1c1410)] focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] dark:hover:border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_55%,white)]"
                        >
                          <div className="relative aspect-[2/3] overflow-hidden">
                            <MoviePoster
                              title={movie.title}
                              src={movie.posterUrl}
                              alt={movie.posterAlt}
                              width={280}
                              height={420}
                              className="h-full w-full scale-[1.04] object-cover transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08] group-hover:opacity-90"
                            />
                          </div>
                          <div className="px-3 py-2.5">
                            <h3 className="truncate text-sm font-bold text-stone-950 dark:text-stone-50">{movie.title}</h3>
                            <SightingCount count={sightingCount} className="mt-1 text-xs" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-2">
                    {results.map((movie) => {
                      const sightingCount = sightingCountByMovie.get(movie.id) ?? 0;
                      const isSeriesTitle = isSeriesByMovie.get(movie.id) ?? false;
                      const syncSnapshot = movie.metadata.syncSnapshot as Record<string, unknown> | undefined;
                      const seriesYearRange = readSeriesYearRange(syncSnapshot);
                      const totalSeasons = readSeriesTotalSeasons(syncSnapshot);
                      const totalEpisodes = readSeriesTotalEpisodes(syncSnapshot);
                      const yearLabel = (isSeriesTitle && seriesYearRange) || movie.releaseYear;
                      const seriesMetaLine = [
                        totalSeasons
                          ? `${totalSeasons} ${totalSeasons === 1 ? "season" : "seasons"}`
                          : undefined,
                        totalEpisodes
                          ? `${totalEpisodes} ${totalEpisodes === 1 ? "episode" : "episodes"}`
                          : undefined,
                        movie.metadata.rating || undefined,
                        movie.genres.slice(0, 3).join(", ") || undefined,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      const movieMetaLine = [
                        movie.runtimeMinutes ? `${movie.runtimeMinutes} min` : undefined,
                        movie.metadata.rating || undefined,
                        movie.genres.slice(0, 3).join(", ") || undefined,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      const accent = (typeof movie.metadata.overrideAccent === 'string' && movie.metadata.overrideAccent) ? movie.metadata.overrideAccent : movie.metadata.pagePalette?.accent ?? null;
                      const accentStyle = accent ? { '--movie-accent': accent } as React.CSSProperties : undefined;

                      return (
                        <Link
                          key={movie.id}
                          href={getMoviePath(movie)}
                          style={accentStyle}
                          className="wr-card group relative grid grid-cols-[8rem_minmax(0,1fr)] overflow-hidden sm:grid-cols-[7rem_minmax(0,1fr)] outline-none transition hover:border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_60%,#1c1410)] focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] dark:hover:border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_55%,white)]"
                        >
                          <div className="relative aspect-[2/3] self-start overflow-hidden bg-stone-200 dark:bg-stone-800">
                            <MoviePoster
                              title={movie.title}
                              src={movie.posterUrl}
                              alt={movie.posterAlt}
                              width={280}
                              height={420}
                              className="h-full w-full scale-[1.04] object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]"
                            />
                          </div>
                          <div className="flex min-w-0 flex-col p-3.5 sm:px-5 sm:py-4">
                            {/* One line on wide screens, so every card is exactly as tall as its poster. */}
                            <h3 className="wr-title-card flex items-baseline gap-2 text-stone-950 sm:text-2xl dark:text-stone-50">
                              <span className="line-clamp-2 sm:block sm:truncate" title={movie.title}>{movie.title}</span>{" "}
                              <span className="shrink-0 font-sans text-base font-medium tracking-normal text-stone-600 max-sm:hidden dark:text-stone-400">
                                {yearLabel}
                              </span>
                            </h3>
                            <p className="mt-0.5 truncate text-xs font-medium text-stone-600 sm:text-sm dark:text-stone-400">
                              <span className="sm:hidden">{yearLabel} · </span>
                              {isSeriesTitle ? seriesMetaLine : movieMetaLine}
                            </p>
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                              {movie.summary}
                            </p>
                            <SightingCount count={sightingCount} className="mt-auto pt-2 text-sm" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )
              ) : null}

              {totalResults > 0 && (
                <CatalogPagination
                  totalResults={totalResults}
                  currentPage={currentPage}
                  pageSize={PAGE_SIZE}
                />
              )}

              {totalResults === 0 ? (
                <EmptyState
                  pose="sniff"
                  title={<>No {RODENT_TYPE_OPTIONS.find((r) => r.id === rodentType)?.plural ?? "rats"} in this hole.</>}
                  action={
                    catalogFiltersActive ? (
                      <Link href="/#catalog" className="wr-btn-ghost">
                        Reset filters
                      </Link>
                    ) : null
                  }
                >
                  Try fewer filters, or submit the sighting yourself.
                </EmptyState>
              ) : null}
            </CatalogResultsWrapper>
          </CatalogPendingProvider>
        </div>
      </section>
    </main>
  );
}

/** The number this site is about, marked with the rat. */
function SightingCount({ count, className = "" }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <p className={`flex items-end gap-1.5 font-bold leading-none text-orange-800 dark:text-orange-300 ${className}`}>
      <RatMark pose="sit" size={15} />
      {count} {count === 1 ? "sighting" : "sightings"}
    </p>
  );
}
