"use client";

import { SelectMenu } from "@/components/ui/select-menu";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { MoviePoster } from "@/components/movie/movie-poster";
import { SearchIcon } from "@/components/ui/icons";
import { ErrorNotice, FieldError } from "@/components/ui/notice";
import { RatMark } from "@/components/ui/rat-mark";

type MovieResult = {
  title: string;
  year: string;
  yearRange?: string;
  imdbId: string;
  kind: "movie" | "series";
  posterUrl: string;
  runtime?: string;
  genre?: string;
  rating?: string;
  imdbRating?: string;
  plot?: string;
  source: "OMDb" | "Seed";
  totalSeasons?: number;
  totalEpisodes?: number;
};

type SearchResponse = {
  configured: boolean;
  error?: string;
  results: MovieResult[];
  hasMore?: boolean;
  page?: number;
};

type EpisodeResult = { number: number; title: string };
type EpisodeLookupResponse = {
  ok: boolean;
  totalSeasons?: number;
  episodes?: EpisodeResult[];
  error?: string;
};

/** "2006 · 151 min · R", leaving out whatever we don't know. */
function formatMovieMetaLine(movie: MovieResult): string {
  const plural = (n: number | undefined, noun: string) =>
    n ? `${n} ${n === 1 ? noun : `${noun}s`}` : undefined;
  const parts =
    movie.kind === "series"
      ? [
          "TV",
          movie.yearRange || movie.year,
          plural(movie.totalSeasons, "season"),
          plural(movie.totalEpisodes, "episode"),
          movie.rating,
        ]
      : [movie.year, movie.runtime, movie.rating];
  return parts.filter((part) => part && part !== "N/A").join(" · ");
}

/** Poster, title and facts: the same row in the result list and once picked. */
function MovieSummary({ movie, action }: { movie: MovieResult; action?: ReactNode }) {
  const stars = Number.parseFloat(movie.imdbRating ?? "");
  return (
    <>
      <MoviePoster
        src={movie.posterUrl}
        alt=""
        width={160}
        height={240}
        className={`aspect-[2/3] shrink-0 object-cover ${action ? "w-20 rounded-lg shadow-card" : "w-12 rounded-md"}`}
      />
      <span className="min-w-0 flex-1">
        <span className={`block font-bold leading-snug text-stone-950 dark:text-stone-50 ${action ? "text-lg" : "text-base"}`}>
          {movie.title}
        </span>
        <span className="mt-0.5 block text-sm font-medium text-stone-600 dark:text-stone-300">
          {formatMovieMetaLine(movie)}
          {stars > 0 ? (
            <span className="whitespace-nowrap text-orange-800 dark:text-orange-300">
              {" "}
              <span aria-hidden>★</span>
              <span className="sr-only">, IMDb rating</span> {stars.toFixed(1)}
            </span>
          ) : null}
        </span>
        {action}
      </span>
    </>
  );
}

export function MovieSearchField({
  fieldErrors = {},
  initialMovie,
  onKindChange,
  onMovieSelect,
  onFieldEdited,
}: {
  fieldErrors?: Record<string, string>;
  initialMovie?: MovieResult;
  onKindChange?: (kind: "movie" | "series" | undefined) => void;
  onMovieSelect?: (movie: MovieResult | undefined) => void;
  /** Lets the form drop a field's error as soon as the field is dealt with. */
  onFieldEdited?: (field: string) => void;
}) {
  const [query, setQuery] = useState(
    initialMovie ? `${initialMovie.title} (${initialMovie.year})` : "",
  );
  const [results, setResults] = useState<MovieResult[]>([]);
  const [selectedMovie, setSelectedMovie] = useState<MovieResult | undefined>(initialMovie);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  /** The query the current results answer, so "no matches" never shows early. */
  const [searchedQuery, setSearchedQuery] = useState("");
  const [searchFailed, setSearchFailed] = useState(false);
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);
  /** Bumped by "Try again" to repeat the same search. */
  const [attempt, setAttempt] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [seasonNumber, setSeasonNumber] = useState("");
  const [episodeNumber, setEpisodeNumber] = useState("");
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [episodes, setEpisodes] = useState<EpisodeResult[]>([]);
  const [isEpisodeLoading, setIsEpisodeLoading] = useState(false);
  const errorId = useId();

  const handleSelectMovie = (movie: MovieResult | undefined) => {
    setSelectedMovie(movie);
    onMovieSelect?.(movie);
  };

  const resetEpisode = () => {
    setSeasonNumber("");
    setEpisodeNumber("");
    setEpisodeTitle("");
    setEpisodes([]);
  };

  const clearSearch = () => {
    handleSelectMovie(undefined);
    setQuery("");
    resetEpisode();
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('[data-field="movieSelection"]')?.focus(),
    );
  };

  const canSearch = query.trim().length >= 2;
  const visibleResults = canSearch && !selectedMovie ? results : [];
  const showSearchFailed = canSearch && !selectedMovie && !isLoading && searchFailed;
  const noMatches =
    canSearch && !selectedMovie && !isLoading && !searchFailed && searchedQuery === query && results.length === 0;

  const isSeries = selectedMovie?.kind === "series";

  useEffect(() => {
    onKindChange?.(selectedMovie?.kind);
  }, [onKindChange, selectedMovie?.kind]);
  const seasonFieldError = fieldErrors.seasonNumber;
  const episodeFieldError = fieldErrors.episodeNumber;
  const seasonOptions = useMemo(() => {
    const total = selectedMovie?.totalSeasons ?? 0;
    if (!isSeries || !Number.isFinite(total) || total < 1) return [];
    return Array.from({ length: total }, (_, i) => String(i + 1));
  }, [isSeries, selectedMovie?.totalSeasons]);

  useEffect(() => {
    if (!canSearch || selectedMovie) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoading(true);
      setSearchFailed(false);
      setLoadMoreFailed(false);
      setCurrentPage(1);
      setHasMore(false);

      try {
        const response = await fetch(
          `/api/movies/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        const payload = (await response.json()) as SearchResponse;

        setSearchedQuery(query);
        setResults(payload.results);
        // "Nothing found" has its own message; only a real failure is an error.
        const nothingFound = /not found|too many/i.test(payload.error ?? "");
        setSearchFailed(Boolean(payload.error) && payload.results.length === 0 && !nothingFound);
        setHasMore(payload.hasMore ?? false);
        setCurrentPage(payload.page ?? 1);
      } catch {
        if (!controller.signal.aborted) {
          setSearchFailed(true);
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [canSearch, query, selectedMovie, attempt]);

  async function loadMore() {
    const nextPage = currentPage + 1;
    setIsLoadingMore(true);
    setLoadMoreFailed(false);
    try {
      const response = await fetch(
        `/api/movies/search?q=${encodeURIComponent(query)}&page=${nextPage}`,
      );
      const payload = (await response.json()) as SearchResponse;
      setResults((prev) => [...prev, ...payload.results]);
      setHasMore(payload.hasMore ?? false);
      setCurrentPage(payload.page ?? nextPage);
    } catch {
      setLoadMoreFailed(true);
    } finally {
      setIsLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!isSeries || !selectedMovie?.imdbId || !seasonNumber) {
      return;
    }
    const controller = new AbortController();
    const run = async () => {
      setIsEpisodeLoading(true);
      try {
        const response = await fetch(
          `/api/movies/episodes?imdbId=${encodeURIComponent(selectedMovie.imdbId)}&season=${encodeURIComponent(seasonNumber)}`,
          { signal: controller.signal },
        );
        const payload = (await response.json()) as EpisodeLookupResponse;
        if (!controller.signal.aborted) {
          if (!response.ok || !payload.ok) {
            setEpisodes([]);
            return;
          }
          const nextEpisodes = payload.episodes ?? [];
          setEpisodes(nextEpisodes);
          if (nextEpisodes.length > 0) {
            const hasSelected = nextEpisodes.some((e) => String(e.number) === episodeNumber);
            if (!hasSelected) {
              setEpisodeNumber("");
              setEpisodeTitle("");
            } else {
              const match = nextEpisodes.find((e) => String(e.number) === episodeNumber);
              setEpisodeTitle(match?.title ?? "");
            }
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setEpisodes([]);
        }
      } finally {
        if (!controller.signal.aborted) setIsEpisodeLoading(false);
      }
    };
    void run();
    return () => controller.abort();
  }, [isSeries, selectedMovie?.imdbId, seasonNumber, episodeNumber]);

  return (
    <div className="flex flex-col gap-4">
      {selectedMovie ? null : (
        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
          <span>
            Movie or show
            <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">
              *
            </span>
          </span>
          <span className="relative block">
            <SearchIcon
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 dark:text-stone-400"
            />
            <input
              data-field="movieSelection"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                handleSelectMovie(undefined);
                setSearchFailed(false);
              }}
              onKeyDown={(event) => {
                // Results appear while typing; Enter would submit the unfinished form.
                if (event.key === "Enter") event.preventDefault();
              }}
              autoComplete="off"
              placeholder="Search by title"
              aria-invalid={Boolean(fieldErrors.movieSelection)}
              aria-describedby={fieldErrors.movieSelection ? errorId : undefined}
              className={`wr-input w-full pl-11 pr-11 ${fieldErrors.movieSelection
                  ? "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400"
                  : ""
                }`}
            />
            {isLoading ? (
              <span
                aria-hidden
                className="absolute right-4 top-1/2 -mt-2 h-4 w-4 animate-spin rounded-full border-2 border-stone-400/40 border-t-orange-600"
              />
            ) : null}
          </span>
          <FieldError id={errorId}>{fieldErrors.movieSelection}</FieldError>
        </label>
      )}

      <input name="movieTitle" type="hidden" value={selectedMovie?.title ?? ""} />
      <input name="movieYear" type="hidden" value={selectedMovie?.year ?? ""} />
      <input name="imdbId" type="hidden" value={selectedMovie?.imdbId ?? ""} />
      <input name="imdbKind" type="hidden" value={selectedMovie?.kind ?? ""} />
      <input
        name="moviePosterUrl"
        type="hidden"
        value={selectedMovie?.posterUrl ?? ""}
      />
      <input name="seasonNumber" type="hidden" value={isSeries ? seasonNumber : ""} />
      <input name="episodeNumber" type="hidden" value={isSeries ? episodeNumber : ""} />
      <input name="episodeTitle" type="hidden" value={isSeries ? episodeTitle : ""} />

      <p role="status" className="sr-only">
        {noMatches
          ? "Nothing found"
          : isLoading
            ? "Searching"
            : visibleResults.length > 0
              ? `${visibleResults.length} ${visibleResults.length === 1 ? "result" : "results"}`
              : ""}
      </p>

      {noMatches ? (
        <div className="flex items-start gap-4 rounded-xl bg-[var(--wr-inset-bg)] p-4 sm:p-5">
          <RatMark pose="look" size={36} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-base font-bold leading-snug text-stone-950 dark:text-stone-50">
              No matches for “{query.trim()}”
            </p>
            <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              Check the spelling, or search for just one word of the title.
            </p>
            <button type="button" onClick={clearSearch} className="wr-btn-ghost wr-btn-sm mt-3">
              Clear search
            </button>
          </div>
        </div>
      ) : null}

      {showSearchFailed ? (
        <ErrorNotice
          title="Search isn’t working right now"
          action={
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="wr-btn-ghost wr-btn-sm"
            >
              Try again
            </button>
          }
        >
          It’s a problem on our side. Anything you’ve filled in below is still here.
        </ErrorNotice>
      ) : null}

      {selectedMovie ? (
        <div className="flex items-center gap-4 sm:gap-5">
          <MovieSummary
            movie={selectedMovie}
            action={
              <button
                type="button"
                onClick={clearSearch}
                className="wr-btn-ghost wr-btn-sm mt-3"
              >
                Change {isSeries ? "show" : "movie"}
              </button>
            }
          />
        </div>
      ) : null}

      {isSeries ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
            <span>
              Season
              <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">
                *
              </span>
            </span>
            {seasonOptions.length > 0 ? (
              <SelectMenu
                field="seasonNumber"
                label="Season"
                placeholder="Select season"
                value={String(seasonNumber)}
                onChange={(next) => {
                  onFieldEdited?.("seasonNumber");
                  setSeasonNumber(next);
                  setEpisodeNumber("");
                  setEpisodeTitle("");
                  setEpisodes([]);
                }}
                options={seasonOptions.map((season) => ({ value: String(season), label: `Season ${season}` }))}
                className={`${seasonFieldError ? "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400" : ""}`}
              />
            ) : (
              <input
                data-field="seasonNumber"
                type="number"
                required
                min={1}
                step={1}
                value={seasonNumber}
                onChange={(event) => {
                  setSeasonNumber(event.currentTarget.value);
                  setEpisodeNumber("");
                  setEpisodeTitle("");
                  setEpisodes([]);
                }}
                className={`wr-input ${seasonFieldError ? "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400" : ""}`}
              />
            )}
            <FieldError>{seasonFieldError}</FieldError>
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
            <span>
              Episode
              <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">
                *
              </span>
            </span>
            {episodes.length > 0 ? (
              <SelectMenu
                field="episodeNumber"
                label="Episode"
                placeholder="Select episode"
                disabled={!seasonNumber}
                value={String(episodeNumber)}
                onChange={(next) => {
                  onFieldEdited?.("episodeNumber");
                  setEpisodeNumber(next);
                  const match = episodes.find((e) => String(e.number) === next);
                  if (match) setEpisodeTitle(match.title);
                }}
                options={episodes.map((ep) => ({
                  value: String(ep.number),
                  label: `E${ep.number}${ep.title ? ` · ${ep.title}` : ""}`,
                }))}
                className={`${episodeFieldError ? "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400" : ""}`}
              />
            ) : (
              <input
                data-field="episodeNumber"
                type="number"
                required
                disabled={!seasonNumber}
                min={1}
                step={1}
                value={episodeNumber}
                onChange={(event) => setEpisodeNumber(event.currentTarget.value)}
                className={`wr-input ${!seasonNumber ? "cursor-not-allowed opacity-60" : ""} ${episodeFieldError ? "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400" : ""}`}
              />
            )}
            <FieldError>{episodeFieldError}</FieldError>
            {isEpisodeLoading ? (
              <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Loading episodes…
              </span>
            ) : null}
            {episodes.length === 0 && !isEpisodeLoading && seasonNumber ? (
              <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                We couldn’t load the episode list, so type the episode number.
              </span>
            ) : null}
          </label>
        </div>
      ) : null}

      {visibleResults.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-[var(--wr-input-border)]">
          <ul className="divide-y divide-[var(--wr-divider)]">
            {visibleResults.map((movie) => (
              <li key={movie.imdbId}>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectMovie(movie);
                    setQuery(`${movie.title} (${movie.year})`);
                    setSearchFailed(false);
                    resetEpisode();
                    onFieldEdited?.("movieSelection");
                  }}
                  aria-label={`Select ${movie.kind === "series" ? "show" : "movie"} ${movie.title} (${movie.year})`}
                  className="group flex w-full cursor-pointer items-center gap-3 p-4 text-left outline-none transition-colors hover:bg-[color-mix(in_srgb,var(--wr-brand-mark)_10%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--wr-brand-mark)_16%,transparent)] sm:gap-4"
                >
                  <MovieSummary movie={movie} />
                  <span
                    aria-hidden
                    className="wr-btn-ghost wr-btn-sm shrink-0 group-hover:border-transparent group-hover:bg-[var(--wr-accent-btn)] group-hover:text-white"
                  >
                    Select
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {hasMore ? (
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="w-full cursor-pointer border-t border-[var(--wr-divider)] p-3 text-sm font-semibold text-stone-700 outline-none transition-colors hover:bg-stone-100 focus-visible:bg-stone-100 disabled:opacity-50 dark:text-stone-200 dark:hover:bg-white/5 dark:focus-visible:bg-white/5"
            >
              {isLoadingMore ? "Loading…" : loadMoreFailed ? "Couldn’t load more. Try again" : "Show more results"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
