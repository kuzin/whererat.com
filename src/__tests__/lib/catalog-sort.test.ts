import { describe, it, expect } from "vitest";
import { catalogSortOptionsFor, resolveCatalogSort } from "@/lib/catalog-sort";

describe("catalog sort", () => {
  it("defaults to best match while searching and latest added otherwise", () => {
    expect(resolveCatalogSort(undefined, "rat")).toBe("best-match");
    expect(resolveCatalogSort("nonsense", "rat")).toBe("best-match");
    expect(resolveCatalogSort(null, "  ")).toBe("latest-added-title");
  });

  it("keeps an explicit choice, including latest added during a search", () => {
    expect(resolveCatalogSort("latest-added-title", "rat")).toBe("latest-added-title");
    expect(resolveCatalogSort("total-sightings", "")).toBe("total-sightings");
  });

  it("only offers best match while searching", () => {
    expect(catalogSortOptionsFor("rat")).toContain("best-match");
    expect(catalogSortOptionsFor("")).not.toContain("best-match");
    expect(resolveCatalogSort("best-match", "")).toBe("latest-added-title");
  });
});
