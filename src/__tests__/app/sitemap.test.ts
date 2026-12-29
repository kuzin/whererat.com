import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ movies: vi.fn(), sightings: vi.fn() }));
vi.mock("@/lib/movie-catalog", () => ({ getCatalogListMovies: h.movies }));
vi.mock("@/lib/moderation-store", () => ({ getMergedSightingsByMovie: h.sightings }));

import sitemap from "@/app/sitemap";

const film = { id: "a", slug: "film-2001", metadata: {} };
const show = { id: "b", slug: "show-2002", metadata: { syncSnapshot: { Type: "series" } } };

beforeEach(() => {
  h.movies.mockResolvedValue([film, show]);
  h.sightings.mockResolvedValue(new Map());
});

const entry = async (suffix: string) => (await sitemap()).find((e) => e.url.endsWith(suffix));

describe("sitemap", () => {
  it("lists the public pages, films and shows", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    for (const path of ["", "/news", "/about", "/movies/film-2001", "/shows/show-2002"]) {
      expect(urls).toContain(`https://whererat.com${path}`);
    }
  });

  it("dates a title by its newest approved sighting, and only when that is known", async () => {
    h.sightings.mockResolvedValue(
      new Map([["a", [
        { submissionReviewedAtISO: "2026-01-02T00:00:00.000Z" },
        { submissionReviewedAtISO: "2026-03-04T00:00:00.000Z" },
        { submissionReviewedAtISO: new Date(0).toISOString() },
      ]]]),
    );
    expect((await entry("film-2001"))?.lastModified).toEqual(new Date("2026-03-04T00:00:00.000Z"));
    expect((await entry("show-2002"))?.lastModified).toBeUndefined();
  });

  it("still serves the static pages when the database is unavailable", async () => {
    h.movies.mockRejectedValue(new Error("no db"));
    expect((await sitemap()).length).toBe(6);
  });
});
