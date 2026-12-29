"use client";

import { SelectMenu } from "@/components/ui/select-menu";
import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MOVIE_SIGHTINGS_PAGE_SIZE,
  buildMovieSightingsPath,
  getMovieSightingsSortOptions,
  movieSightingsSortLabels,
  type MovieSightingsSortOption,
} from "@/lib/whererat";

type SortProps = {
  moviePath: string;
  sort: MovieSightingsSortOption;
  palette: boolean;
  isSeries: boolean;
  sortLabelRats?: string;
};

export function MovieSightingsSortControl({ moviePath, sort, palette, isSeries, sortLabelRats }: SortProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const sortOptions = getMovieSightingsSortOptions(isSeries);

  const selectSkin = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--movie-column-wash)_40%,rgb(253_251_246))] dark:bg-[color-mix(in_srgb,var(--movie-accent)_16%,rgb(26_20_14))] dark:text-stone-100"
    : "border-[var(--wr-card-border)] bg-[var(--wr-surface-cream-muted)]";

  const pushSort = (nextSort: MovieSightingsSortOption) => {
    const href = buildMovieSightingsPath(moviePath, {
      sort: nextSort,
      page: 1,
    });
    startTransition(() => router.push(href, { scroll: false }));
  };

  return (
    <label className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:max-w-none">
      <span className="whitespace-nowrap text-sm font-bold text-stone-800 dark:text-stone-200">
        Sort by
      </span>
      <SelectMenu
        label="Sort by"
        className={`min-w-[12.5rem] flex-1 sm:flex-initial ${selectSkin}`}
        value={sort}
        disabled={pending}
        onChange={(next) => pushSort(next as MovieSightingsSortOption)}
        options={sortOptions.map((option) => ({
          value: option,
          label: option === "rats" && sortLabelRats ? sortLabelRats : movieSightingsSortLabels[option],
        }))}
      />
    </label>
  );
}

type PageProps = {
  moviePath: string;
  sort: MovieSightingsSortOption;
  safePage: number;
  pageCount: number;
  totalCount: number;
  palette: boolean;
  placement?: "top" | "bottom";
};

export function MovieSightingsPagingBar({
  moviePath,
  sort,
  safePage,
  pageCount,
  totalCount,
  palette,
  placement = "top",
}: PageProps) {
  const from =
    totalCount === 0 ? 0 : (safePage - 1) * MOVIE_SIGHTINGS_PAGE_SIZE + 1;
  const to = Math.min(
    safePage * MOVIE_SIGHTINGS_PAGE_SIZE,
    totalCount,
  );

  // Nothing to page through.
  if (pageCount <= 1) return null;
  const isBottom = placement === "bottom";

  const navLandmarkLabel = isBottom
    ? "Sightings pagination (bottom)"
    : "Sightings pagination (top)";

  const prevEnabledSkin = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--movie-column-wash)_55%,rgb(253_251_246))] text-[color-mix(in_srgb,var(--movie-accent)_32%,rgb(44_38_35))] dark:bg-[color-mix(in_srgb,var(--movie-accent)_16%,rgb(26_20_14))] dark:text-[color-mix(in_srgb,var(--movie-accent)_42%,rgb(245_240_232))]"
    : "border-[var(--wr-card-border)] bg-white text-stone-950 dark:bg-stone-800 dark:text-stone-100";

  const nextEnabledSkin = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--movie-accent)_82%,rgb(253_224_71))] text-stone-950 dark:bg-[color-mix(in_srgb,var(--movie-accent)_52%,rgb(85_55_22))] dark:text-[color-mix(in_srgb,var(--movie-accent)_10%,rgb(255_252_244))]"
    : "wr-selected";

  const disabledSkin = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)] text-[color-mix(in_srgb,var(--movie-accent)_44%,rgb(120_113_108))] dark:text-[color-mix(in_srgb,var(--movie-accent)_38%,rgb(161_161_170))]"
    : "border-[var(--wr-divider)] text-stone-500 dark:text-stone-400";

  const bottomDividerSkin = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)]"
    : "border-[var(--wr-divider)]";

  return (
    <div
      role="navigation"
      aria-label={navLandmarkLabel}
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${isBottom
        ? `mt-10 border-t pt-8 ${bottomDividerSkin}`
        : "mt-5 mb-6"
        }`}
    >
      <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
        Showing{" "}
        <span className="tabular-nums text-stone-950 dark:text-stone-50">
          {from}–{to}
        </span>{" "}
        of{" "}
        <span className="tabular-nums text-stone-950 dark:text-stone-50">
          {totalCount}
        </span>
        {pageCount > 1 ? (
          <>
            {" "}
            · Page <span className="tabular-nums">{safePage}</span> / {pageCount}
          </>
        ) : null}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {pageCount > 1 && safePage > 1 ? (
          <Link
            prefetch={false}
            href={buildMovieSightingsPath(moviePath, {
              sort,
              page: safePage - 1,
            })}
            className={`wr-btn px-4 py-2 text-xs font-bold uppercase tracking-wider hover:brightness-[0.98] ${prevEnabledSkin}`}
            scroll={false}
          >
            ← Previous
          </Link>
        ) : (
          <span
            className={`inline-flex rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider ${disabledSkin}`}
          >
            ← Previous
          </span>
        )}
        {pageCount > 1 && safePage < pageCount ? (
          <Link
            prefetch={false}
            href={buildMovieSightingsPath(moviePath, {
              sort,
              page: safePage + 1,
            })}
            className={`wr-btn px-4 py-2 text-xs font-bold uppercase tracking-wider hover:brightness-[0.98] ${nextEnabledSkin}`}
            scroll={false}
          >
            Next →
          </Link>
        ) : (
          <span
            className={`inline-flex rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider ${disabledSkin}`}
          >
            Next →
          </span>
        )}
      </div>
    </div>
  );
}
