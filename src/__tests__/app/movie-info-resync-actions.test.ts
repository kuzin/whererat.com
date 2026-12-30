/* eslint-disable @typescript-eslint/no-explicit-any -- loosely-typed captured override payloads */
/**
 * updateMovieInfo and resyncMovieFromImdb from src/app/movies/[slug]/actions.ts.
 * (updateSightingInfo / deleteSighting / deleteMovie are in movie-sighting-actions.test.ts.)
 * Every collaborator is mocked; `redirect` throws a tagged error carrying the URL.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const h = vi.hoisted(() => {
  class RedirectSignal extends Error {
    constructor(public url: string) {
      super(`NEXT_REDIRECT:${url}`);
    }
  }
  return {
    RedirectSignal,
    session: null as null | { id: string; name: string; username: string; email: string; role: "owner" | "moderator" },
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "signed" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new h.RedirectSignal(url);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ MODERATOR_SESSION_COOKIE: "whererat_moderator" }));
vi.mock("@/lib/moderator-session", () => ({ verifyModeratorSession: vi.fn(async () => h.session) }));
vi.mock("@/lib/movie-edit-store", () => ({
  clearMovieOverride: vi.fn(),
  deleteMovieById: vi.fn(),
  getMovieOverride: vi.fn(async () => ({ title: "Edited" })),
  updateMovieOverride: vi.fn(),
}));
vi.mock("@/lib/movie-imdb-sync", () => ({
  SyncSourcesDownError: class extends Error {},
  syncMovieFromImdb: vi.fn(),
}));
vi.mock("@/lib/moderation-store", () => ({ reviewSubmission: vi.fn() }));
vi.mock("@/lib/sighting-edit-store", () => ({ deleteSightingById: vi.fn(), updateSightingOverride: vi.fn() }));
vi.mock("@/lib/movie-catalog", () => ({
  getCatalogMovieByImdbId: vi.fn(),
  getCatalogMovieBySlug: vi.fn(),
}));
vi.mock("@/lib/media-storage", () => ({
  persistSightingFiles: vi.fn().mockResolvedValue([]),
  parseSightingImageGalleryForm: vi.fn().mockResolvedValue([]),
  SIGHTING_GALLERY_FIELD_NAMES: {},
  SIGHTING_GALLERY_SENTINEL: "sightingImageListManaged",
}));

import { hideReview, updateMovieInfo, resyncMovieFromImdb } from "@/app/movies/[slug]/actions";
import { revalidatePath } from "next/cache";
import { clearMovieOverride, updateMovieOverride } from "@/lib/movie-edit-store";
import { SyncSourcesDownError, syncMovieFromImdb } from "@/lib/movie-imdb-sync";
import { getCatalogMovieBySlug } from "@/lib/movie-catalog";

const mockBySlug = vi.mocked(getCatalogMovieBySlug);
const mockUpdate = vi.mocked(updateMovieOverride);
const mockClear = vi.mocked(clearMovieOverride);
const mockRevalidate = vi.mocked(revalidatePath);
const mockSync = vi.mocked(syncMovieFromImdb);

const MOD = { id: "mod-1", name: "Mo", username: "mo", email: "mo@x.io", role: "moderator" as const };

function baseMovie(over: Record<string, unknown> = {}, meta: Record<string, unknown> = {}) {
  return {
    id: "m-1",
    slug: "ratatouille",
    title: "Ratatouille",
    releaseYear: 2007,
    runtimeMinutes: 111,
    summary: "orig summary",
    posterUrl: "https://img/p.jpg",
    genres: ["Animation"],
    externalIds: { imdb: "tt0382932", tmdb: undefined },
    metadata: {
      tagline: "old tag",
      rating: "G",
      productionCountries: ["US"],
      syncSnapshot: { Type: "movie" },
      ...meta,
    },
    ...over,
  } as never;
}

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

async function run(fn: (fd: FormData) => Promise<unknown>, fd: FormData) {
  try {
    await fn(fd);
    return { redirect: undefined as string | undefined };
  } catch (e) {
    if (e instanceof h.RedirectSignal) return { redirect: e.url };
    throw e;
  }
}

const override = () => mockUpdate.mock.calls.at(-1)![1] as Record<string, any> & { metadata: Record<string, any> };

const savedEnv: Record<string, string | undefined> = {};
const ENV = ["OMDB_API_KEY"];

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of ENV) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
  h.session = MOD;
  mockBySlug.mockResolvedValue(baseMovie());
  mockUpdate.mockResolvedValue(undefined);
});

afterEach(() => {
  for (const k of ENV) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  vi.unstubAllGlobals();
});

// ─────────────────────────────────────────────────────────────────────────────
describe("updateMovieInfo", () => {
  it("requires a moderator session and writes nothing without one", async () => {
    h.session = null;
    expect((await run(updateMovieInfo, form({ slug: "ratatouille", title: "x" }))).redirect).toBe("/login");
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockBySlug).not.toHaveBeenCalled();
  });

  it("an unknown slug bounces to the catalog without writing", async () => {
    mockBySlug.mockResolvedValue(undefined);
    expect((await run(updateMovieInfo, form({ slug: "nope" }))).redirect).toBe("/#catalog");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("a blank slug is looked up as empty and rejected", async () => {
    mockBySlug.mockResolvedValue(undefined);
    await run(updateMovieInfo, form({ slug: "  " }));
    expect(mockBySlug).toHaveBeenCalledWith("");
  });

  it("writes trimmed fields, parses lists, and redirects with a toast", async () => {
    const r = await run(
      updateMovieInfo,
      form({
        slug: "ratatouille",
        title: "  New Title ",
        releaseYear: "2008",
        runtimeMinutes: "120",
        summary: " New summary ",
        posterUrl: " https://img/new.jpg ",
        genres: " Horror , ,Comedy ",
        countries: "France, ,Italy",
        tagline: " tag ",
        rating: " PG ",
        director: " D ",
        writers: "W",
        cast: "C",
        imdbRating: "8.1",
        imdbVotes: "1,000",
        metascore: "90",
        awards: "A",
        originalLanguage: "fr",
        ratFacts: " Remy is blue. \r\n\r\nHe cooks.",
      }),
    );
    expect(r.redirect).toBe("/movies/ratatouille?toast=movie-saved");
    expect(mockUpdate).toHaveBeenCalledWith("m-1", expect.any(Object));
    const o = override();
    expect(o).toMatchObject({
      title: "New Title",
      releaseYear: 2008,
      runtimeMinutes: 120,
      summary: "New summary",
      posterUrl: "https://img/new.jpg",
      genres: ["Horror", "Comedy"],
    });
    expect(o.metadata).toMatchObject({
      tagline: "tag",
      rating: "PG",
      director: "D",
      writers: "W",
      cast: "C",
      imdbRating: "8.1",
      imdbVotes: "1,000",
      metascore: "90",
      awards: "A",
      originalLanguage: "fr",
      productionCountries: ["France", "Italy"],
      ratFacts: ["Remy is blue.", "He cooks."],
      syncSnapshot: { Type: "movie" },
    });
    expect(mockRevalidate).toHaveBeenCalledWith("/movies/ratatouille");
    expect(mockRevalidate).toHaveBeenCalledWith("/shows/ratatouille");
    expect(mockRevalidate).toHaveBeenCalledWith("/moderation");
  });

  it("blank title / summary / poster / genres / countries keep the current values", async () => {
    await run(
      updateMovieInfo,
      form({ slug: "ratatouille", title: "  ", summary: "", posterUrl: "", genres: "", countries: "" }),
    );
    const o = override();
    expect(o).toMatchObject({
      title: "Ratatouille",
      summary: "orig summary",
      posterUrl: "https://img/p.jpg",
      genres: ["Animation"],
    });
    expect(o.metadata.productionCountries).toEqual(["US"]);
  });

  it("series are redirected to /shows/<slug>", async () => {
    mockBySlug.mockResolvedValue(baseMovie({}, { syncSnapshot: { Type: "series" } }));
    expect((await run(updateMovieInfo, form({ slug: "ratatouille" }))).redirect).toBe(
      "/shows/ratatouille?toast=movie-saved",
    );
  });

  describe("accent colour", () => {
    it.each([
      ["#ABCDEF", "#abcdef"],
      ["abcdef", "#abcdef"],
      ["  #00FF7f ", "#00ff7f"],
    ])("normalises %j -> %s", async (input, expected) => {
      await run(updateMovieInfo, form({ slug: "ratatouille", overrideAccent: input }));
      expect(override().metadata.overrideAccent).toBe(expected);
    });

    it.each([[""], ["   "], ["#fff"], ["red"], ["#12345g"], ["#1234567"], ["url(javascript:alert(1))"], ["#abcdef; background:url(x)"]])(
      "clears (null) for %j so the JSONB merge overwrites a stored accent",
      async (input) => {
        await run(updateMovieInfo, form({ slug: "ratatouille", overrideAccent: input }));
        expect(override().metadata.overrideAccent).toBeNull();
      },
    );
  });

  it("does not let hostile text escape into anything but values", async () => {
    await run(updateMovieInfo, form({ slug: "ratatouille", title: "'; drop table movies;--" }));
    expect(override().title).toBe("'; drop table movies;--");
  });

  it("propagates a store failure without redirecting to success", async () => {
    mockUpdate.mockRejectedValue(new Error("db down"));
    await expect(run(updateMovieInfo, form({ slug: "ratatouille" }))).rejects.toThrow("db down");
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("BUG: a blank / non-numeric release year or runtime is written as 0 / NaN (no parseReleaseYear-style validation)", async () => {
    await run(updateMovieInfo, form({ slug: "ratatouille", releaseYear: "", runtimeMinutes: "abc" }));
    const o = override();
    expect(o.releaseYear).toBe(2007);
    expect(o.runtimeMinutes).toBe(111);
  });

  it("BUG: out-of-range / fractional years and runtimes are forwarded to Postgres (int4) instead of rejected", async () => {
    await run(updateMovieInfo, form({ slug: "ratatouille", releaseYear: "99999999999", runtimeMinutes: "-5.5" }));
    const o = override();
    expect(Number.isInteger(o.releaseYear) && o.releaseYear >= 1800 && o.releaseYear <= 2200).toBe(true);
    expect(Number.isInteger(o.runtimeMinutes) && o.runtimeMinutes > 0).toBe(true);
  });

  it("BUG: manual pagePalette / pagePaletteDark are 'cleared' with undefined, which JSON drops, so the stored values survive the `metadata || $11` merge (file's own comment says to use null)", async () => {
    mockBySlug.mockResolvedValue(
      baseMovie({}, { pagePalette: { wash: "#111111", columnWash: "#222222", accent: "#333333", heroBloom: "#444444" } }),
    );
    await run(updateMovieInfo, form({ slug: "ratatouille" }));
    const meta = override().metadata;
    expect(meta.pagePalette).toBeNull();
    expect(meta.pagePaletteDark).toBeNull();
  });

  describe("edits survive the next sync", () => {
    const manualAfter = async (fields: Record<string, string>, meta: Record<string, unknown> = {}) => {
      mockBySlug.mockResolvedValue(baseMovie({}, meta));
      // What the form sends when nothing was touched.
      const untouched = {
        slug: "ratatouille", title: "Ratatouille", releaseYear: "2007", runtimeMinutes: "111", summary: "orig summary",
        posterUrl: "https://img/p.jpg", genres: "Animation", countries: "US", tagline: "old tag", rating: "G",
      };
      await run(updateMovieInfo, form({ ...untouched, ...fields }));
      return override().metadata.manualFields as string[];
    };

    it("saving without changes locks nothing", async () => {
      expect(await manualAfter({})).toEqual([]);
    });

    it("locks only what changed, and keeps earlier locks", async () => {
      expect(await manualAfter({ posterUrl: "https://img/mine.jpg", tagline: "New" })).toEqual(["posterUrl", "tagline"]);
      expect(await manualAfter({ summary: "Mine" }, { manualFields: ["tagline"] })).toEqual(["summary", "tagline"]);
    });

    it("clearing a field hands it back to the sync", async () => {
      expect(await manualAfter({ tagline: "", countries: "" }, { manualFields: ["tagline", "productionCountries"] })).toEqual([]);
    });
  });

  it("saves a header address we can show, ignores one we can't, and clears an empty one", async () => {
    const header = "https://image.tmdb.org/t/p/original/a.jpg";
    const save = async (value: string) => {
      mockBySlug.mockResolvedValue(baseMovie({}, { syncedHeaderBannerUrl: "https://image.tmdb.org/t/p/original/old.jpg" }));
      await run(updateMovieInfo, form({ slug: "ratatouille", syncedHeaderBannerUrl: value }));
      return override().metadata.syncedHeaderBannerUrl;
    };
    expect(await save(header)).toBe(header);
    expect(await save("https://evil.example/x.jpg")).toBe("https://image.tmdb.org/t/p/original/old.jpg");
    expect(await save("")).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("resyncMovieFromImdb", () => {
  const resync = () => run(resyncMovieFromImdb, form({ slug: "ratatouille" }));

  beforeEach(() => {
    process.env.OMDB_API_KEY = "omdb-key";
    mockSync.mockResolvedValue({ override: {}, tmdb: "ok", isSeries: false });
  });

  it("requires a moderator session", async () => {
    h.session = null;
    expect((await resync()).redirect).toBe("/login");
    expect(mockSync).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
  });

  it("an unknown slug bounces to the catalog", async () => {
    mockBySlug.mockResolvedValue(undefined);
    expect((await resync()).redirect).toBe("/#catalog");
    expect(mockSync).not.toHaveBeenCalled();
  });

  it("without an OMDb key it clears the override and reports resync-no-key", async () => {
    delete process.env.OMDB_API_KEY;
    expect((await resync()).redirect).toBe("/movies/ratatouille?toast=resync-no-key");
    expect(mockClear).toHaveBeenCalledWith("m-1");
    expect(mockSync).not.toHaveBeenCalled();
  });

  it("reports resync-failed when no source answered, or syncing is off", async () => {
    mockSync.mockRejectedValueOnce(new SyncSourcesDownError("down"));
    expect((await resync()).redirect).toBe("/movies/ratatouille?toast=resync-failed");
    mockSync.mockResolvedValueOnce(undefined);
    expect((await resync()).redirect).toBe("/movies/ratatouille?toast=resync-failed");
  });

  it("runs the shared sync, refreshes the pages and says how TMDB went", async () => {
    expect((await resync()).redirect).toBe("/movies/ratatouille?toast=resync-complete&meta=1&tmdbbanner=ok");
    expect(mockSync).toHaveBeenCalledWith(expect.objectContaining({ id: "m-1" }));
    for (const path of ["/movies/ratatouille", "/shows/ratatouille", "/moderation"]) {
      expect(mockRevalidate).toHaveBeenCalledWith(path);
    }
  });

  it("goes to the address for the title's NEW type", async () => {
    mockSync.mockResolvedValue({ override: {}, tmdb: "failed", isSeries: true });
    expect((await resync()).redirect).toBe("/shows/ratatouille?toast=resync-complete&meta=1&tmdbbanner=failed");
  });

  it("propagates a store failure (no success redirect)", async () => {
    mockSync.mockRejectedValue(new Error("db down"));
    await expect(resync()).rejects.toThrow("db down");
  });
});

describe("hiding reviews", () => {
  const meta = { imdbReviews: [{ id: "a" }, { id: "b" }], hiddenReviewIds: ["z"] };
  const hide = (reviewId: string) => run(hideReview, form({ slug: "ratatouille", reviewId }));

  it("requires a moderator session", async () => {
    h.session = null;
    expect((await hide("a")).redirect).toBe("/login");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("takes the review off the page, remembers it, and keeps earlier edits", async () => {
    mockBySlug.mockResolvedValue(baseMovie({}, meta));
    expect((await hide("a")).redirect).toContain("toast=review-hidden");
    expect(mockUpdate.mock.calls[0]![1]).toMatchObject({
      title: "Edited",
      metadata: { imdbReviews: [{ id: "b" }], hiddenReviewIds: ["z", "a"], tagline: "old tag" },
    });
  });

  it("ignores a review that isn't there", async () => {
    mockBySlug.mockResolvedValue(baseMovie({}, meta));
    await hide("nope");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("brings hidden reviews back by refreshing without the hidden list", async () => {
    process.env.OMDB_API_KEY = "omdb-key";
    mockBySlug.mockResolvedValue(baseMovie({}, meta));
    mockSync.mockResolvedValue({ override: {}, tmdb: "ok", isSeries: false });
    const { redirect } = await run(resyncMovieFromImdb, form({ slug: "ratatouille", restoreReviews: "1" }));
    expect(redirect).toContain("tab=rat-views");
    expect(mockSync.mock.calls[0]![0]).toMatchObject({ metadata: { hiddenReviewIds: [] } });
  });
});
