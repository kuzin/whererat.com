"use client";

import { SelectMenu } from "@/components/ui/select-menu";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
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
