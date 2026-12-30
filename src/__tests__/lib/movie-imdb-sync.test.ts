/* eslint-disable @typescript-eslint/no-explicit-any -- loosely-typed captured override payloads */
/**
 * movie-imdb-sync.ts: the TMDB and OMDb merge and the catalog-wide
 * resync loop. fetch, the DB write, TMDB and palette extraction are mocked.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const h = vi.hoisted(() => ({
  updateOverride: vi.fn(),
  getCatalogMovies: vi.fn(),
  tmdb: vi.fn(),
  extract: vi.fn(),
}));
vi.mock("@/lib/movie-edit-store", () => ({ updateMovieOverride: h.updateOverride }));
vi.mock("@/lib/movie-catalog", () => ({ getCatalogMovies: h.getCatalogMovies }));
vi.mock("@/lib/tmdb", () => ({ fetchTmdbTitle: h.tmdb }));
vi.mock("@/lib/movie-page-palette", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/movie-page-palette")>();
  return { ...actual, extractMoviePagePalette: h.extract };
});

import {
  syncMovieFromImdb,
  resyncAllCatalogMoviesFromImdb,
} from "@/lib/movie-imdb-sync";
import type { Movie } from "@/lib/whererat";

const PALETTE = { wash: "#fff9eb", columnWash: "#fffdf6", accent: "#ea580c", heroBloom: "#2b1a10" };

function movie(id: string, over: { imdb?: string; metadata?: Record<string, unknown>; poster?: string; tmdb?: string } = {}): Movie {
  return {
    id,
    slug: id,
    title: `Title ${id}`,
    releaseYear: 2000,
    runtimeMinutes: 90,
    genres: ["Drama"],
    posterTone: "bg-x",
    posterUrl: over.poster ?? "https://img.example/p.jpg",
    backdropUrl: "",
    posterAlt: "",
    externalIds: { imdb: over.imdb ?? "tt0382932", tmdb: over.tmdb },
    summary: "orig",
    metadata: {
      tagline: "",
      rating: "PG",
      director: "",
      originalLanguage: "en",
      productionCountries: [],
      metadataProvider: "IMDb seed",
      lastSyncedAt: "",
      ...(over.metadata ?? {}),
    },
  } as unknown as Movie;
}

type Plan = {
  omdb?: Record<string, unknown> | "http-error" | "throw" | "bad-json";
  seasons?: Record<string, { Episodes?: unknown[] } | "http-error" | "throw">;
};

let fetchMock: ReturnType<typeof vi.fn>;
let warn: ReturnType<typeof vi.spyOn>;
const savedKey = process.env.OMDB_API_KEY;

function installFetch(plan: Plan = {}) {
  fetchMock = vi.fn(async (input: string | URL) => {
    const url = new URL(String(input));
    if (url.hostname === "www.omdbapi.com") {
      const season = url.searchParams.get("Season");
      if (season) {
        const s = plan.seasons?.[season];
        if (s === "throw") throw new TypeError("net");
        if (s === "http-error") return new Response("x", { status: 500 });
        return s ? Response.json({ Response: "True", ...s }) : Response.json({ Response: "False" });
      }
      const o = plan.omdb;
      if (o === "throw") throw new TypeError("net");
      if (o === "http-error") return new Response("x", { status: 500 });
      if (o === "bad-json") return new Response("<html>", { status: 200 });
      return o ? Response.json({ Response: "True", ...o }) : Response.json({ Response: "False" });
    }
    return new Response("?", { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
}

const omdbCalls = () => fetchMock.mock.calls.filter(([u]) => String(u).includes("omdbapi.com"));
const written = () => h.updateOverride.mock.calls.at(-1)![1] as Record<string, any> & { metadata: Record<string, any> };

beforeEach(() => {
  Object.values(h).forEach((m) => m.mockReset());
  h.updateOverride.mockResolvedValue(undefined);
  h.tmdb.mockResolvedValue({ status: "not-found" });
  h.extract.mockResolvedValue(null);
  h.getCatalogMovies.mockResolvedValue([]);
  delete process.env.OMDB_API_KEY;
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  installFetch();
});
afterEach(() => {
  if (savedKey === undefined) delete process.env.OMDB_API_KEY;
  else process.env.OMDB_API_KEY = savedKey;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  warn.mockRestore();
});

describe("syncMovieFromImdb", () => {
  it("does nothing for a movie without an IMDb id", async () => {
    await syncMovieFromImdb(movie("m1", { imdb: "" }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(h.updateOverride).not.toHaveBeenCalled();
  });

  it("without an OMDb key, skips OMDb entirely but still writes what TMDB has", async () => {
    h.tmdb.mockResolvedValue({ status: "ok", title: { related: [{ id: "9", title: "R" }] } });
    await syncMovieFromImdb(movie("m1"));
    expect(omdbCalls()).toHaveLength(0);
    expect(h.updateOverride).toHaveBeenCalledWith("m1", expect.any(Object));
    expect(written().metadata.imdbRelated).toHaveLength(1);
    expect(written()).not.toHaveProperty("title");
  });

  it("merges OMDb details into the override and metadata", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({
      omdb: {
        Title: "Ratatouille",
        Year: "2007",
        Runtime: "111 min",
        Genre: "Animation, Comedy, , Family",
        Plot: "A rat cooks.",
        Poster: "https://p.example/new.jpg",
        Rated: "G",
        Director: "Brad Bird",
        Writer: "Brad Bird",
        Actors: "Patton Oswalt",
        imdbRating: "8.1",
        imdbVotes: "900,000",
        Metascore: "96",
        Awards: "Won 1 Oscar",
        Language: "English",
        Country: "United States, France",
      },
    });
    await syncMovieFromImdb(movie("m1"));
    const w = written();
    expect(w).toMatchObject({
      title: "Ratatouille",
      releaseYear: 2007,
      runtimeMinutes: 111,
      genres: ["Animation", "Comedy", "Family"],
      summary: "A rat cooks.",
      posterUrl: "https://p.example/new.jpg",
    });
    expect(w.metadata).toMatchObject({
      rating: "G",
      director: "Brad Bird",
      writers: "Brad Bird",
      cast: "Patton Oswalt",
      imdbRating: "8.1",
      imdbVotes: "900,000",
      metascore: "96",
      awards: "Won 1 Oscar",
      originalLanguage: "English",
      productionCountries: ["United States", "France"],
      metadataProvider: "OMDb via IMDb ID",
    });
    expect(w.metadata.lastSyncedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("requests OMDb with the key, the id and the full plot", async () => {
    process.env.OMDB_API_KEY = "secret-key";
    installFetch({ omdb: { Title: "T" } });
    await syncMovieFromImdb(movie("m1"));
    const url = new URL(String(omdbCalls()[0]![0]));
    expect(url.searchParams.get("apikey")).toBe("secret-key");
    expect(url.searchParams.get("i")).toBe("tt0382932");
    expect(url.searchParams.get("plot")).toBe("full");
  });

  it("treats 'N/A' OMDb fields as absent so existing values are preserved", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({
      omdb: { Title: "N/A", Year: "N/A", Runtime: "N/A", Genre: "N/A", Plot: "N/A", Poster: "N/A", Rated: "N/A", Director: "N/A", imdbRating: "N/A", Country: "N/A" },
    });
    await syncMovieFromImdb(movie("m1", { metadata: { rating: "PG-13", director: "Old Dir" } }));
    const w = written();
    for (const k of ["title", "runtimeMinutes", "genres", "summary", "posterUrl"]) expect(w).not.toHaveProperty(k);
    expect(w.metadata.rating).toBe("PG-13");
    expect(w.metadata.director).toBe("Old Dir");
    expect(w.metadata).not.toHaveProperty("imdbRating");
  });

  it("an unparseable Year keeps the current release year", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: { Title: "T", Year: "TBD" } });
    await syncMovieFromImdb(movie("m1"));
    expect(written()).not.toHaveProperty("releaseYear");
  });

  it("a series year range uses the start year and records the raw range in the snapshot", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: { Title: "S", Year: "2010–2015", Type: "series", totalSeasons: "2" }, seasons: { 1: { Episodes: [{}, {}, {}] }, 2: { Episodes: [{}, {}] } } });
    await syncMovieFromImdb(movie("m1"));
    expect(written().releaseYear).toBe(2010);
    expect(written().metadata.syncSnapshot).toMatchObject({
      Year: "2010–2015",
      Type: "series",
      totalSeasons: "2",
      totalEpisodes: 5,
    });
  });

  it("preserves existing snapshot keys and overlays new ones", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: { Title: "T", Year: "2001" } });
    await syncMovieFromImdb(movie("m1", { metadata: { syncSnapshot: { Keep: "me", Year: "1999" } } }));
    expect(written().metadata.syncSnapshot).toMatchObject({ Keep: "me", Year: "2001" });
  });

  it("keeps existing metadata keys (e.g. a manual accent) through a sync", async () => {
    await syncMovieFromImdb(movie("m1", { metadata: { overrideAccent: "#123456", tagline: "tag" } }));
    expect(written().metadata).toMatchObject({ overrideAccent: "#123456", tagline: "tag" });
  });

  describe("season / episode counting", () => {
    it("skips failing seasons and sums the rest", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({
        omdb: { Title: "S", Type: "series", totalSeasons: "4" },
        seasons: { 1: { Episodes: [{}, {}] }, 2: "http-error", 3: "throw", 4: { Episodes: [{}] } },
      });
      await syncMovieFromImdb(movie("m1"));
      expect(written().metadata.syncSnapshot.totalEpisodes).toBe(3);
    });

    it("caps per-season lookups at 20", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: { Title: "S", Type: "series", totalSeasons: "150" } });
      await syncMovieFromImdb(movie("m1"));
      const seasonCalls = omdbCalls().filter(([u]) => new URL(String(u)).searchParams.has("Season"));
      expect(seasonCalls).toHaveLength(20);
    });

    it("makes no season requests for movies / junk season counts", async () => {
      process.env.OMDB_API_KEY = "k";
      for (const totalSeasons of [undefined, "N/A", "0", "-3"]) {
        installFetch({ omdb: { Title: "M", totalSeasons } });
        await syncMovieFromImdb(movie("m1"));
        expect(omdbCalls().filter(([u]) => new URL(String(u)).searchParams.has("Season"))).toHaveLength(0);
        expect(written().metadata.syncSnapshot).not.toHaveProperty("totalEpisodes");
      }
    });

    it("reads TotalSeasons as an alternative key", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: { Title: "S", TotalSeasons: "1" }, seasons: { 1: { Episodes: [{}] } } });
      await syncMovieFromImdb(movie("m1"));
      expect(written().metadata.syncSnapshot).toMatchObject({ totalSeasons: "1", totalEpisodes: 1 });
    });
  });

  describe("OMDb failures", () => {
    it.each(["http-error", "throw", "bad-json"] as const)("%s from OMDb does not throw and does not blank the movie", async (mode) => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: mode });
      h.tmdb.mockResolvedValue({ status: "ok", title: { related: [{ id: "9", title: "R" }] } });
      await expect(syncMovieFromImdb(movie("m1"))).resolves.toBeDefined();
      const w = written();
      expect(w).not.toHaveProperty("title");
      expect(w).not.toHaveProperty("summary");
      expect(w.metadata.imdbRelated).toHaveLength(1);
    });

    it("Response:False from OMDb is treated as no data", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({});
      await syncMovieFromImdb(movie("m1"));
      expect(written()).not.toHaveProperty("title");
    });
  });

  describe("reviews, related titles, photos and videos", () => {
    const old = { imdbReviews: [{ id: "old" }], imdbRelated: [{ id: "old" }], imdbVideos: [{ id: "old" }], imdbImages: [{ id: "old" }] };

    it("replaces what was stored, also when TMDB has none", async () => {
      h.tmdb.mockResolvedValue({ status: "ok", title: { reviews: [], related: [{ id: "1" }], videos: [], images: [{ id: "/a.jpg" }] } });
      await syncMovieFromImdb(movie("m1", { metadata: old }));
      expect(written().metadata).toMatchObject({ imdbReviews: [], imdbRelated: [{ id: "1" }], imdbVideos: [], imdbImages: [{ id: "/a.jpg" }] });
    });

    it("leaves out reviews a moderator hid", async () => {
      h.tmdb.mockResolvedValue({ status: "ok", title: { reviews: [{ id: "a" }, { id: "b" }], related: [], videos: [], images: [] } });
      await syncMovieFromImdb(movie("m1", { metadata: { hiddenReviewIds: ["a"] } }));
      expect(written().metadata).toMatchObject({ imdbReviews: [{ id: "b" }], hiddenReviewIds: ["a"] });
    });

    it("keeps what was stored while TMDB is out of reach", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: { Title: "T" } });
      h.tmdb.mockResolvedValue({ status: "failed" });
      await syncMovieFromImdb(movie("m1", { metadata: old }));
      expect(written().metadata).toMatchObject(old);
    });
  });

  it("leaves rat facts to the moderators", async () => {
    await syncMovieFromImdb(movie("m1", { metadata: { ratFacts: ["Remy is blue."] } }));
    expect(written().metadata.ratFacts).toEqual(["Remy is blue."]);
  });

  it("asks nothing of IMDb", async () => {
    process.env.OMDB_API_KEY = "k";
    await syncMovieFromImdb(movie("m1"));
    expect(fetchMock.mock.calls.map(([url]) => new URL(String(url)).hostname)).toEqual(["www.omdbapi.com"]);
  });

  describe("palette and trailer", () => {
    it("stores a light palette plus derived dark one when extraction works", async () => {
      h.extract.mockResolvedValue(PALETTE);
      await syncMovieFromImdb(movie("m1"));
      expect(written().metadata.syncedPalette).toEqual(PALETTE);
      expect(written().metadata.syncedPaletteDark).toBeTruthy();
      expect(written().metadata.syncedPaletteDark).not.toEqual(PALETTE);
    });

    it("omits palettes if extraction returns null, and swallows extraction errors", async () => {
      await syncMovieFromImdb(movie("m1"));
      expect(written().metadata).not.toHaveProperty("syncedPalette");
      h.extract.mockRejectedValue(new Error("sharp exploded"));
      await expect(syncMovieFromImdb(movie("m1"))).resolves.toBeDefined();
    });

    it("extracts from the OMDb poster (Amazon art upsized) in preference to the stored poster", async () => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: { Title: "T", Poster: "https://m.media-amazon.com/images/M/x._V1_SX300.jpg" } });
      await syncMovieFromImdb(movie("m1", { poster: "https://old.example/p.jpg" }));
      expect(String(h.extract.mock.calls[0]![0])).toContain("media-amazon.com");
      expect(String(h.extract.mock.calls[0]![0])).toContain("_V1_UX1000.jpg");
    });

    it("falls back to the stored poster for palette extraction without OMDb data", async () => {
      await syncMovieFromImdb(movie("m1", { poster: "https://old.example/p.jpg" }));
      expect(h.extract).toHaveBeenCalledWith("https://old.example/p.jpg");
    });
  });

  describe("TMDB", () => {
    const TITLE = {
      posterUrl: "https://image.tmdb.org/t/p/w780/p.jpg",
      backdropUrl: "https://image.tmdb.org/t/p/original/b.jpg",
      tagline: "He's dying to become a chef.",
      overview: "A rat dreams of cooking.",
      releaseYear: 1963,
      cast: "A, B, C, D",
      director: "TMDB Director",
      youtubeTrailerKey: "yt123",
    };
    const OMDB = { Title: "T", Year: "1964", Plot: "The rat wins.", Poster: "https://p.example/o.jpg", Actors: "A", Director: "OMDb Director" };

    beforeEach(() => {
      process.env.OMDB_API_KEY = "k";
      installFetch({ omdb: OMDB });
      h.tmdb.mockResolvedValue({ status: "ok", title: TITLE });
    });

    it("wins for cover, header, plot, tagline, cast and year; OMDb keeps the credits", async () => {
      await syncMovieFromImdb(movie("m1"));
      expect(h.tmdb).toHaveBeenCalledWith("tt0382932", { fresh: true });
      expect(written()).toMatchObject({
        posterUrl: TITLE.posterUrl,
        backdropUrl: TITLE.backdropUrl,
        summary: TITLE.overview,
        releaseYear: 1963,
      });
      expect(written().metadata).toMatchObject({
        syncedHeaderBannerUrl: TITLE.backdropUrl,
        tagline: TITLE.tagline,
        cast: TITLE.cast,
        director: "OMDb Director",
        youtubeTrailerKey: "yt123",
        metadataProvider: "TMDB and OMDb",
      });
    });

    it("names a series' creators when OMDb has no director", async () => {
      installFetch({ omdb: { ...OMDB, Director: "N/A" } });
      await syncMovieFromImdb(movie("m1"));
      expect(written().metadata.director).toBe("TMDB Director");
    });

    it("takes the episode count from TMDB without asking OMDb season by season", async () => {
      h.tmdb.mockResolvedValue({ status: "ok", title: { episodeCount: 40 } });
      installFetch({ omdb: { ...OMDB, Type: "series", totalSeasons: "5" } });
      const sync = await syncMovieFromImdb(movie("m1"));
      expect(sync?.isSeries).toBe(true);
      expect(written().metadata.syncSnapshot.totalEpisodes).toBe(40);
      expect(omdbCalls()).toHaveLength(1);
    });

    it("falls back to OMDb for a title TMDB doesn't have", async () => {
      h.tmdb.mockResolvedValue({ status: "not-found" });
      await syncMovieFromImdb(movie("m1", { metadata: { metadataProvider: "TMDB and OMDb" } }));
      expect(written()).toMatchObject({ posterUrl: OMDB.Poster, summary: OMDB.Plot, releaseYear: 1964 });
    });

    it.each(["failed", "not-configured"])("%s: a title with TMDB data keeps it instead of dropping back to OMDb", async (status) => {
      h.tmdb.mockResolvedValue({ status });
      await syncMovieFromImdb(movie("m1", { metadata: { metadataProvider: "TMDB and OMDb", cast: "A, B, C, D" } }));
      for (const key of ["posterUrl", "summary", "releaseYear"]) expect(written()).not.toHaveProperty(key);
      expect(written().metadata).toMatchObject({ cast: "A, B, C, D", metadataProvider: "TMDB and OMDb" });
    });

    it("leaves a moderator's edits alone, and records what the source said", async () => {
      await syncMovieFromImdb(
        movie("m1", { metadata: { manualFields: ["posterUrl", "syncedHeaderBannerUrl", "tagline"], tagline: "Mine", syncedHeaderBannerUrl: "https://mine/h.jpg" } }),
      );
      expect(written()).not.toHaveProperty("posterUrl");
      expect(written()).not.toHaveProperty("backdropUrl");
      expect(written().summary).toBe(TITLE.overview);
      expect(written().metadata).toMatchObject({ tagline: "Mine", syncedHeaderBannerUrl: "https://mine/h.jpg" });
      expect(written().metadata.syncSnapshot).toMatchObject({ tagline: TITLE.tagline, posterUrl: TITLE.posterUrl });
    });
  });

  it("reports a failure (and writes nothing) when every upstream request fails", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: "throw" });
    h.tmdb.mockResolvedValue({ status: "failed" });
    await expect(syncMovieFromImdb(movie("m1"))).rejects.toThrow(/no source answered/);
    expect(h.updateOverride).not.toHaveBeenCalled();
  });

  it("still succeeds when TMDB answers but has nothing to add (empty is not failure)", async () => {
    installFetch({});
    await expect(syncMovieFromImdb(movie("m1"))).resolves.toBeDefined();
    expect(h.updateOverride).toHaveBeenCalledOnce();
  });

  it("succeeds when only OMDb answers", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: { Title: "Ratatouille", Year: "2007", Director: "Brad Bird" } });
    h.tmdb.mockResolvedValue({ status: "failed" });
    await expect(syncMovieFromImdb(movie("m1"))).resolves.toBeDefined();
    expect(written().metadata.director).toBe("Brad Bird");
  });

  it("propagates a failure to persist the override", async () => {
    h.updateOverride.mockRejectedValue(new Error("db down"));
    await expect(syncMovieFromImdb(movie("m1"))).rejects.toThrow("db down");
  });

  it("an outage is not recorded as a successful sync (no fresh lastSyncedAt stamp), and resync counts it as an error", async () => {
    process.env.OMDB_API_KEY = "k";
    installFetch({ omdb: "http-error" });
    h.tmdb.mockResolvedValue({ status: "failed" });
    const stale = movie("m1", { metadata: { lastSyncedAt: "2020-01-01", metadataProvider: "IMDb seed" } });
    await expect(syncMovieFromImdb(stale)).rejects.toThrow();
    expect(h.updateOverride).not.toHaveBeenCalled();

    h.getCatalogMovies.mockResolvedValue([stale]);
    expect(await resyncAllCatalogMoviesFromImdb()).toMatchObject({ total: 1, synced: 0, errors: 1 });
  });
});

describe("resyncAllCatalogMoviesFromImdb", () => {
  const ids = () => h.updateOverride.mock.calls.map(([id]) => id as string);
  const withSync = (id: string, lastSyncedAt: unknown) => movie(id, { metadata: { lastSyncedAt } });

  it("handles an empty catalogue", async () => {
    expect(await resyncAllCatalogMoviesFromImdb()).toEqual({ total: 0, synced: 0, errors: 0, truncated: false });
  });

  it("syncs everything by default and reports totals", async () => {
    h.getCatalogMovies.mockResolvedValue([movie("a"), movie("b"), movie("c")]);
    expect(await resyncAllCatalogMoviesFromImdb()).toEqual({ total: 3, synced: 3, errors: 0, truncated: false });
  });

  it("goes stale-first: never-synced titles, then oldest first", async () => {
    h.getCatalogMovies.mockResolvedValue([
      withSync("recent", "2026-03-01"),
      withSync("never", ""),
      withSync("old", "2020-01-01"),
      withSync("junk", "not-a-date"),
    ]);
    await resyncAllCatalogMoviesFromImdb();
    expect(ids().slice(0, 2).sort()).toEqual(["junk", "never"]);
    expect(ids().slice(2)).toEqual(["old", "recent"]);
  });

  it("when every title has a sync date, rotationSeed rotates the starting point", async () => {
    h.getCatalogMovies.mockResolvedValue([withSync("a", "2020-01-01"), withSync("b", "2021-01-01"), withSync("c", "2022-01-01")]);
    await resyncAllCatalogMoviesFromImdb({ rotationSeed: 1 });
    expect(ids()).toEqual(["b", "c", "a"]);
  });

  it("rotation handles negative, fractional, huge and non-finite seeds without crashing", async () => {
    h.getCatalogMovies.mockResolvedValue([withSync("a", "2020-01-01"), withSync("b", "2021-01-01"), withSync("c", "2022-01-01")]);
    for (const [seed, first] of [[-1, "c"], [4, "b"], [1.9, "b"], [Number.NaN, "a"], [Infinity, "a"]] as const) {
      h.updateOverride.mockClear();
      await resyncAllCatalogMoviesFromImdb({ rotationSeed: seed });
      expect(ids()[0]).toBe(first);
    }
  });

  it("ignores rotationSeed while any title has never been synced", async () => {
    h.getCatalogMovies.mockResolvedValue([withSync("a", "2020-01-01"), withSync("never", "")]);
    await resyncAllCatalogMoviesFromImdb({ rotationSeed: 1 });
    expect(ids()).toEqual(["never", "a"]);
  });

  it("counts individual failures as errors without aborting the run", async () => {
    h.getCatalogMovies.mockResolvedValue([movie("a"), movie("bad"), movie("c")]);
    h.updateOverride.mockImplementation(async (id: string) => {
      if (id === "bad") throw new Error("db");
    });
    expect(await resyncAllCatalogMoviesFromImdb()).toEqual({ total: 3, synced: 2, errors: 1, truncated: false });
    expect(h.updateOverride).toHaveBeenCalledTimes(3);
  });

  it("stops at the time budget and reports truncation", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    h.getCatalogMovies.mockResolvedValue(["a", "b", "c", "d", "e"].map((id) => movie(id)));
    h.updateOverride.mockImplementation(async () => {
      vi.setSystemTime(Date.now() + 5000);
    });
    const out = await resyncAllCatalogMoviesFromImdb({ maxDurationMs: 8000 });
    expect(out).toEqual({ total: 5, synced: 2, errors: 0, truncated: true });
  });

  it.each([0, -5, Number.NaN, Infinity, undefined])("budget %s means no deadline (full run)", async (budget) => {
    h.getCatalogMovies.mockResolvedValue([movie("a"), movie("b")]);
    const out = await resyncAllCatalogMoviesFromImdb({ maxDurationMs: budget as number | undefined });
    expect(out).toMatchObject({ synced: 2, truncated: false });
  });

  it("runs batches concurrently up to the requested level, clamped to 1..5", async () => {
    h.getCatalogMovies.mockResolvedValue(Array.from({ length: 12 }, (_, i) => movie(`m${i}`)));
    for (const [requested, expectedMax] of [[undefined, 1], [0, 1], [-4, 1], [3, 3], [99, 5]] as const) {
      let inflight = 0;
      let peak = 0;
      h.updateOverride.mockReset();
      h.updateOverride.mockImplementation(async () => {
        inflight++;
        peak = Math.max(peak, inflight);
        await new Promise((r) => setTimeout(r, 1));
        inflight--;
      });
      await resyncAllCatalogMoviesFromImdb({ concurrency: requested });
      expect(peak).toBe(expectedMax);
    }
  });

  it("propagates a catalogue read failure", async () => {
    h.getCatalogMovies.mockRejectedValue(new Error("db down"));
    await expect(resyncAllCatalogMoviesFromImdb()).rejects.toThrow("db down");
  });
});
