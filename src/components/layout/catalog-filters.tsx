"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon, SortIcon } from "@/components/ui/icons";
import { RodentTypeIcon } from "@/components/ui/rodent-type-icon";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  catalogSortLabels,
  catalogSortOptionsFor,
  defaultCatalogSort,
  resolveCatalogSort,
  type CatalogSortKey,
} from "@/lib/catalog-sort";
import { RODENT_TYPE_OPTIONS } from "@/lib/whererat";

export type CatalogView = "list" | "card";

// Shared pending state so CatalogResultsWrapper can dim results while CatalogFilters navigates.
type PendingCtx = { isPending: boolean; startTransition: React.TransitionStartFunction };
const PendingContext = createContext<PendingCtx>({
  isPending: false,
  startTransition: (fn) => fn(),
});

export function CatalogPendingProvider({ children }: { children: React.ReactNode }) {
  const [isPending, startTransition] = useTransition();
  return (
    <PendingContext.Provider value={{ isPending, startTransition }}>
      {children}
    </PendingContext.Provider>
  );
}

export function CatalogResultsWrapper({ children }: { children: React.ReactNode }) {
  const { isPending } = useContext(PendingContext);
  return (
    <div
      className={`relative mt-5 transition-opacity duration-150${isPending ? " pointer-events-none select-none opacity-40" : ""}`}
    >
      {children}
    </div>
  );
}

type Props = {
  availableGenres: string[];
  availableRodentTypes: string[];
  defaultQuery: string;
  totalResults: number;
  totalCatalog: number;
};

export function CatalogFilters({
  availableGenres,
  availableRodentTypes,
  defaultQuery,
  totalResults,
  totalCatalog,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isPending, startTransition } = useContext(PendingContext);
  const [query, setQuery] = useState(defaultQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derive filter values from URL — reactive to back/forward navigation, no effects needed.
  const genre = searchParams.get("genre") ?? "all";
  const rodentType = searchParams.get("rodent") ?? "all";
  // `sortParam` is the visitor's explicit choice; without one, the default depends on the query.
  const sortParam = searchParams.get("sort");
  const sort = resolveCatalogSort(sortParam, defaultQuery);
  const view: CatalogView = searchParams.get("view") === "card" ? "card" : "list";

  // Sync query from URL on back/forward navigation (skip when user is mid-type).
  useEffect(() => { if (!debounceRef.current) setQuery(defaultQuery); }, [defaultQuery]);

  const navigate = (q: string, g: string, r: string, s: string | null, v: CatalogView) => {
    const urlParams = new URLSearchParams();
    if (q.trim()) urlParams.set("q", q.trim());
    if (g !== "all") urlParams.set("genre", g);
    if (r !== "all") urlParams.set("rodent", r);
    const nextSort = resolveCatalogSort(s, q);
    if (nextSort !== defaultCatalogSort(q)) urlParams.set("sort", nextSort);
    if (v !== "list") urlParams.set("view", v);
    const search = urlParams.toString();
    const href = search ? `/?${search}#catalog` : "/#catalog";
    startTransition(() => router.push(href, { scroll: false }));
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => navigate(value, genre, rodentType, sortParam, view), 350);
  };

  const handleGenreChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate(query, value, rodentType, sortParam, view);
  };

  const handleRodentTypeChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate(query, genre, value, sortParam, view);
  };

  const handleSortChange = (value: CatalogSortKey) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate(query, genre, rodentType, value, view);
  };

  const handleViewChange = (value: CatalogView) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate(query, genre, rodentType, sortParam, value);
  };

  const clearQuery = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = null;
    setQuery("");
    navigate("", genre, rodentType, sortParam, view);
  };

  const clearAll = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = null;
    setQuery("");
    navigate("", "all", "all", sortParam, view);
  };

  const filtered = genre !== "all" || rodentType !== "all" || defaultQuery.trim() !== "";
  const countLabel =
    totalResults < totalCatalog
      ? `${totalResults} of ${totalCatalog}`
      : `${totalResults} ${totalResults === 1 ? "movie" : "movies"}`;

  const activeSelect = "!border-[var(--wr-selected-bg)] font-semibold";

  return (
    <div>
      <div className="wr-card grid grid-cols-6 gap-2.5 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:p-4 lg:grid-cols-[minmax(0,1fr)_10rem_10.5rem_15rem_auto]">
        <div className="relative col-span-6 sm:col-span-4 lg:col-span-1">
          <SearchIcon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 dark:text-stone-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (debounceRef.current) clearTimeout(debounceRef.current);
                navigate(query, genre, rodentType, sortParam, view);
              }
            }}
            placeholder="Title or IMDb ID"
            className="wr-input w-full pl-11 pr-24 text-base sm:text-sm"
            aria-label="Search movies by title or IMDb ID"
          />
          <p
            role="status"
            className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium tabular-nums text-stone-600 transition-opacity dark:text-stone-400${isPending ? " opacity-50" : ""}`}
          >
            {countLabel}
          </p>
        </div>
        <SelectMenu
          label="Genre"
          value={genre}
          onChange={handleGenreChange}
          options={[
            { value: "all", label: "Any genre" },
            ...availableGenres.map((item) => ({ value: item, label: item })),
          ]}
          className={`col-span-3 w-full min-w-0 sm:col-span-1 ${genre !== "all" ? activeSelect : ""}`}
        />
        <SelectMenu
          label="Rodent"
          value={rodentType}
          onChange={handleRodentTypeChange}
          options={[
            { value: "all", label: "Any rodent" },
            ...availableRodentTypes.map((id) => ({ value: id, label: rodentLabel(id), icon: rodentIcon(id) })),
          ]}
          className={`col-span-3 w-full min-w-0 sm:col-span-1 ${rodentType !== "all" ? activeSelect : ""}`}
        />
        <SelectMenu
          label="Sort by"
          prefix={
            <>
              <SortIcon size={16} className="hidden sm:block" />
              Sort:
            </>
          }
          value={sort}
          onChange={(next) => handleSortChange(next as CatalogSortKey)}
          options={catalogSortOptionsFor(defaultQuery).map((option) => ({ value: option, label: catalogSortLabels[option] }))}
          className="col-span-4 w-full min-w-0 sm:col-span-1"
        />
        <div className="col-span-2 flex h-11 items-stretch gap-1 rounded-xl border border-[var(--wr-input-border)] bg-[var(--wr-input-bg)] p-1 sm:col-span-1">
          <ViewButton label="List" active={view === "list"} onClick={() => handleViewChange("list")}>
            <rect x="1" y="2" width="12" height="2" rx="1" />
            <rect x="1" y="6" width="12" height="2" rx="1" />
            <rect x="1" y="10" width="12" height="2" rx="1" />
          </ViewButton>
          <ViewButton label="Cards" active={view === "card"} onClick={() => handleViewChange("card")}>
            <rect x="1" y="1" width="5" height="5" rx="1" />
            <rect x="8" y="1" width="5" height="5" rx="1" />
            <rect x="1" y="8" width="5" height="5" rx="1" />
            <rect x="8" y="8" width="5" height="5" rx="1" />
          </ViewButton>
        </div>

        {filtered && (
          <div className="col-span-full mt-1 flex flex-wrap items-center gap-2 border-t border-[var(--wr-divider)] pt-3">
            {genre !== "all" && (
              <FilterChip onClear={() => handleGenreChange("all")}>{genre}</FilterChip>
            )}
            {rodentType !== "all" && (
              <FilterChip onClear={() => handleRodentTypeChange("all")}>
                {rodentIcon(rodentType)}
                {rodentLabel(rodentType)}
              </FilterChip>
            )}
            {defaultQuery.trim() && (
              <FilterChip onClear={clearQuery}>
                <span className="max-w-48 truncate">“{defaultQuery.trim()}”</span>
              </FilterChip>
            )}
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto rounded-lg px-2 py-1 text-sm font-semibold text-stone-600 transition hover:text-stone-950 dark:text-stone-300 dark:hover:text-white"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function rodentLabel(id: string) {
  return RODENT_TYPE_OPTIONS.find((option) => option.id === id)?.label ?? id;
}

function rodentIcon(id: string) {
  const option = RODENT_TYPE_OPTIONS.find((item) => item.id === id);
  return option ? (
    <span aria-hidden className="-my-1 shrink-0">
      <RodentTypeIcon openmojiCode={option.openmojiCode} label="" rodentId={option.id} size={22} />
    </span>
  ) : null;
}

function FilterChip({ onClear, children }: { onClear: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="group/chip inline-flex h-8 items-center gap-1.5 rounded-full border border-orange-700/25 bg-orange-600/10 pl-3 pr-1.5 text-sm font-semibold text-orange-900 transition hover:border-orange-700/50 hover:bg-orange-600/15 dark:border-orange-400/25 dark:bg-orange-500/15 dark:text-orange-100 dark:hover:border-orange-400/50"
    >
      {children}
      <span className="inline-flex size-5 items-center justify-center rounded-full transition group-hover/chip:bg-[var(--wr-selected-bg)] group-hover/chip:text-white">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="m1.5 1.5 7 7m0-7-7 7" />
        </svg>
      </span>
      <span className="sr-only">(remove)</span>
    </button>
  );
}

function ViewButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${label} view`}
      aria-label={`${label} view`}
      aria-pressed={active}
      className={`flex flex-1 items-center justify-center rounded-lg px-3 transition-colors ${active ? "wr-selected" : "text-stone-600 hover:bg-[var(--wr-inset-bg)] hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100"}`}
    >
      <svg width="16" height="16" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

type PaginationProps = {
  totalResults: number;
  currentPage: number;
  pageSize: number;
};

export function CatalogPagination({ totalResults, currentPage, pageSize }: PaginationProps) {
  const searchParams = useSearchParams();

  if (totalResults <= pageSize) return null;

  const totalPages = Math.ceil(totalResults / pageSize);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;
  const rangeStart = (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalResults);

  const hrefFor = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) params.delete("page");
    else params.set("page", String(page));
    const search = params.toString();
    return search ? `/?${search}#catalog` : "/#catalog";
  };

  return (
    <div className="mt-8 flex items-center justify-between gap-4 border-t border-[var(--wr-divider)] pt-6">
      <PageLink href={hasPrev ? hrefFor(currentPage - 1) : undefined} label="Previous page">
        ← Previous
      </PageLink>

      <p className="text-center text-sm font-semibold tabular-nums text-stone-600 dark:text-stone-400">
        Showing {rangeStart}–{rangeEnd} of {totalResults} movies
      </p>

      <PageLink href={hasNext ? hrefFor(currentPage + 1) : undefined} label="Next page">
        Next →
      </PageLink>
    </div>
  );
}

/** A real link, so crawlers and visitors without JavaScript can reach every page; inert at the ends. */
function PageLink({
  href,
  label,
  children,
}: {
  href: string | undefined;
  label: string;
  children: React.ReactNode;
}) {
  const className =
    "wr-btn-ghost px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40";
  return href ? (
    <Link href={href} scroll={false} aria-label={label} className={className}>
      {children}
    </Link>
  ) : (
    <button type="button" disabled aria-label={label} className={className}>
      {children}
    </button>
  );
}
