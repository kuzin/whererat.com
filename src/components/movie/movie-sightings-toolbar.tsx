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
  isSeries: boolean;
  sortLabelRats?: string;
};

export function MovieSightingsSortControl({ moviePath, sort, isSeries, sortLabelRats }: SortProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const sortOptions = getMovieSightingsSortOptions(isSeries);

  const pushSort = (nextSort: MovieSightingsSortOption) => {
    const href = buildMovieSightingsPath(moviePath, {
      sort: nextSort,
      page: 1,
    });
    startTransition(() => router.push(href, { scroll: false }));
  };

  return (
      <SelectMenu
        label="Sort by"
        className="min-w-[12.5rem] grow sm:grow-0"
        value={sort}
        disabled={pending}
        onChange={(next) => pushSort(next as MovieSightingsSortOption)}
        options={sortOptions.map((option) => ({
          value: option,
          label: option === "rats" && sortLabelRats ? sortLabelRats : movieSightingsSortLabels[option],
        }))}
      />
  );
}

type PageProps = {
  moviePath: string;
  sort: MovieSightingsSortOption;
  safePage: number;
  pageCount: number;
  totalCount: number;
};

export function MovieSightingsPagingBar({
  moviePath,
  sort,
  safePage,
  pageCount,
  totalCount,
}: PageProps) {
  const from =
    totalCount === 0 ? 0 : (safePage - 1) * MOVIE_SIGHTINGS_PAGE_SIZE + 1;
  const to = Math.min(
    safePage * MOVIE_SIGHTINGS_PAGE_SIZE,
    totalCount,
  );

  // Nothing to page through.
  if (pageCount <= 1) return null;

  const step = (page: number, label: string) =>
    page >= 1 && page <= pageCount ? (
      <Link
        prefetch={false}
        href={buildMovieSightingsPath(moviePath, { sort, page })}
        className="wr-btn-ghost"
        scroll={false}
      >
        {label}
      </Link>
    ) : (
      <span aria-disabled className="wr-btn-ghost pointer-events-none opacity-50">
        {label}
      </span>
    );

  return (
    <nav
      aria-label="Sightings pages"
      className="mt-6 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm font-semibold tabular-nums text-stone-700 dark:text-stone-300">
        {from}–{to} of {totalCount}
      </p>
      <div className="flex items-center gap-2">
        {step(safePage - 1, "Previous")}
        {step(safePage + 1, "Next")}
      </div>
    </nav>
  );
}
