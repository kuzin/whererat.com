/** Homepage sort options, shared by the server page and the client filter bar. */
export const catalogSortLabels = {
  "best-match": "Best match",
  "latest-added-title": "Latest added",
  "latest-sighting": "Latest sighting",
  "most-rats-logged": "Most rodents",
  "total-sightings": "Most sightings",
} as const;

export type CatalogSortKey = keyof typeof catalogSortLabels;

/** "Best match" only means something while searching, so it's offered (and the default) only then. */
export function catalogSortOptionsFor(query: string): CatalogSortKey[] {
  const keys = Object.keys(catalogSortLabels) as CatalogSortKey[];
  return query.trim() ? keys : keys.filter((key) => key !== "best-match");
}

export function defaultCatalogSort(query: string): CatalogSortKey {
  return query.trim() ? "best-match" : "latest-added-title";
}

/** The `sort` URL value if it's valid for this query, otherwise the query's default. */
export function resolveCatalogSort(value: string | null | undefined, query: string): CatalogSortKey {
  return catalogSortOptionsFor(query).find((key) => key === value) ?? defaultCatalogSort(query);
}
