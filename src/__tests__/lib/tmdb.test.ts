import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchTmdbTitle, pickBackdropPath } from "@/lib/tmdb";
import { upsizeAmazonPosterUrl } from "@/lib/amazon-poster-url";

const DETAILS = {
  poster_path: "/p.jpg",
  backdrop_path: "/default.jpg",
  tagline: " Fear it. ",
  overview: "A plot.",
  release_date: "1963-10-10",
  runtime: 115,
  credits: {
    cast: ["A", "B", "C", "D", "E", "F", "G"].map((name) => ({ name })),
    crew: [{ name: "Dee", job: "Director" }, { name: "Dee", job: "Director" }, { name: "Pat", job: "Producer" }],
  },
  videos: {
    results: [
      { site: "Vimeo", type: "Trailer", official: true, key: "vimeo" },
      { site: "YouTube", type: "Teaser", official: true, key: "teaser" },
      { site: "YouTube", type: "Trailer", official: false, key: "fan" },
      { site: "YouTube", type: "Trailer", official: true, key: "official" },
    ],
  },
};

let found: unknown;
let details: unknown;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubEnv("TMDB_READ_ACCESS_TOKEN", "tok");
  vi.stubEnv("TMDB_API_READ_ACCESS_TOKEN", "");
  vi.stubEnv("TMDB_BEARER_TOKEN", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  found = { movie_results: [{ id: 7 }], tv_results: [] };
  details = DETAILS;
  fetchMock = vi.fn(async (url: URL) => Response.json(url.pathname.includes("/find/") ? found : details));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const requested = () => fetchMock.mock.calls.map(([url]) => url as URL);

describe("fetchTmdbTitle", () => {
  it("makes no request without a token", async () => {
    vi.stubEnv("TMDB_READ_ACCESS_TOKEN", " ");
    expect(await fetchTmdbTitle("tt0057076")).toEqual({ status: "not-configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps a movie", async () => {
    expect(await fetchTmdbTitle("tt0057076")).toEqual({
      status: "ok",
      title: {
        posterUrl: "https://image.tmdb.org/t/p/w780/p.jpg",
        backdropUrl: "https://image.tmdb.org/t/p/original/default.jpg",
        tagline: "Fear it.",
        overview: "A plot.",
        releaseYear: 1963,
        runtimeMinutes: 115,
        episodeCount: undefined,
        director: "Dee",
        cast: "A, B, C, D, E, F",
        youtubeTrailerKey: "official",
        reviews: [],
        related: [],
        videos: [
          expect.objectContaining({ id: "fan", contentType: "Trailer", url: "https://www.youtube.com/watch?v=fan" }),
          expect.objectContaining({ id: "teaser", contentType: "Teaser" }),
        ],
        images: [],
      },
    });
    expect(requested().map((u) => u.pathname)).toEqual(["/3/find/tt0057076", "/3/movie/7"]);
    expect(requested()[1]!.searchParams.get("include_image_language")).toBe("en,null");
    expect((fetchMock.mock.calls[0]![1] as RequestInit).headers).toMatchObject({ Authorization: "Bearer tok" });
  });

  it("maps a series: creators, first air date and episode count", async () => {
    found = { movie_results: [], tv_results: [{ id: 9 }] };
    details = { first_air_date: "2010-09-26", number_of_episodes: 52, created_by: [{ name: "Julian" }] };
    const result = await fetchTmdbTitle("tt1606375");
    expect(requested()[1]!.pathname).toBe("/3/tv/9");
    expect(result).toMatchObject({ title: { director: "Julian", releaseYear: 2010, episodeCount: 52 } });
  });

  it("maps reviews to plain text and spots rodents", async () => {
    details = {
      reviews: {
        results: [
          {
            id: "r1",
            author: "Remy",
            author_details: { rating: 9 },
            content: "**Loved** the _rat_.\r\n\r\n> It&#x27;s <em>fun</em>, see [this](https://x.example) snake_case",
            created_at: "2020-04-12T10:00:00.000Z",
          },
          { id: "r2", author: " ", author_details: { rating: null }, content: "It was rated highly by everyone who sat near me." },
          { id: "r3", content: "  " },
        ],
      },
    };
    expect(await fetchTmdbTitle("tt1")).toMatchObject({
      title: {
        reviews: [
          { id: "r1", author: "Remy", text: "Loved the rat. It's fun, see this snake_case", rating: 9, date: "2020-04-12", mentionsRat: true },
          { id: "r2", author: "Anonymous", rating: undefined, date: "", mentionsRat: false },
        ],
      },
    });
  });

  it("leaves out reviews that are crude or too short, and tidies the rest", async () => {
    const content = (text: string) => ({ id: text.slice(0, 8), content: text });
    const long = "A long and thoughtful look at a man and his rats.";
    details = {
      reviews: {
        results: [
          content("Awesome"),
          content(`${long} What the fuck.`),
          content(`${long} It was f**k awful.`),
          content(`1 ${long}\\\r\n\\_\\_\\_\\_\\_\\_\r\nDon\\'t miss it\\!`),
          content(`2 ${long} Read my full review at: https://blog.example/a.b?c=1\r\n\r\nRating: A-`),
          content(`3 ${long}\r\nFULL REVIEW @ https://www.blog.example/x`),
        ],
      },
    };
    const result = await fetchTmdbTitle("tt1");
    expect(result.status === "ok" && result.title.reviews.map((review) => review.text)).toEqual([
      `1 ${long} Don't miss it!`,
      `2 ${long} Rating: A-`,
      `3 ${long}`,
    ]);
  });

  it("maps related movies and shows with a link to each", async () => {
    details = {
      recommendations: {
        results: [
          { id: 1, media_type: "movie", title: "Willard", release_date: "2003-03-14", poster_path: "/w.jpg", vote_average: 6.1 },
          { id: 2, media_type: "tv", name: "Rats", first_air_date: "", vote_average: 0 },
          { id: 3 },
        ],
      },
    };
    expect(await fetchTmdbTitle("tt1")).toMatchObject({
      title: {
        related: [
          { id: "1", title: "Willard", year: 2003, posterUrl: "https://image.tmdb.org/t/p/w342/w.jpg", rating: 6.1, url: "https://www.themoviedb.org/movie/1" },
          { id: "2", title: "Rats", year: undefined, posterUrl: undefined, rating: undefined, url: "https://www.themoviedb.org/tv/2" },
        ],
      },
    });
  });

  it("offers photos without lettering, and not the header again", async () => {
    const image = (file_path: string, iso_639_1: string | null = null) => ({ file_path, width: 1920, height: 1080, iso_639_1 });
    details = { backdrop_path: "/head.jpg", images: { backdrops: [image("/head.jpg"), image("/logo.jpg", "en"), image("/a.jpg")] } };
    expect(await fetchTmdbTitle("tt1")).toMatchObject({
      title: { images: [{ id: "/a.jpg", url: "https://image.tmdb.org/t/p/original/a.jpg", width: 1920, height: 1080 }] },
    });
  });

  it("tells a title TMDB doesn't have from an outage", async () => {
    found = { movie_results: [], tv_results: [] };
    expect(await fetchTmdbTitle("tt1")).toEqual({ status: "not-found" });
    fetchMock.mockResolvedValue(new Response("x", { status: 500 }));
    expect(await fetchTmdbTitle("tt1")).toEqual({ status: "failed" });
    fetchMock.mockRejectedValue(new TypeError("net"));
    expect(await fetchTmdbTitle("tt1")).toEqual({ status: "failed" });
  });

  it("skips the cache only for a fresh sync", async () => {
    await fetchTmdbTitle("tt1");
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ next: { revalidate: 86400 } });
    await fetchTmdbTitle("tt1", { fresh: true });
    expect(fetchMock.mock.calls[2]![1]).toMatchObject({ cache: "no-store" });
  });
});

describe("pickBackdropPath", () => {
  const art = (file_path: string, over = {}) => ({ file_path, width: 3840, iso_639_1: null, vote_average: 5, vote_count: 10, ...over });
  const pick = (...backdrops: ReturnType<typeof art>[]) => pickBackdropPath({ images: { backdrops }, backdrop_path: "/default" });

  it("keeps TMDB's own pick when it is wide and has no lettering", () => {
    expect(pick(art("/liked", { vote_average: 9 }), art("/default", { vote_average: 1 }))).toBe("/default");
    expect(pick(art("/liked"), art("/default", { width: 1280 }))).toBe("/liked");
    expect(pick(art("/liked"), art("/default", { iso_639_1: "en" }))).toBe("/liked");
  });

  it("otherwise prefers the best-liked art without lettering that is wide enough", () => {
    expect(
      pick(
        art("/lettered", { iso_639_1: "en", vote_average: 9 }),
        art("/small", { width: 1280, vote_average: 9 }),
        art("/ok"),
        art("/liked", { vote_average: 6 }),
      ),
    ).toBe("/liked");
  });

  it("doesn't let a single perfect vote win", () => {
    expect(pick(art("/one-vote", { vote_average: 10, vote_count: 1 }), art("/liked", { vote_average: 7, vote_count: 30 }))).toBe("/liked");
  });

  it("falls back to TMDB's pick, then to the widest, then to nothing", () => {
    expect(pick(art("/lettered", { iso_639_1: "en" }))).toBe("/default");
    expect(pickBackdropPath({ images: { backdrops: [art("/a", { width: 800 }), art("/b", { width: 1000 })] } })).toBe("/b");
    expect(pickBackdropPath({})).toBeUndefined();
  });
});

describe("upsizeAmazonPosterUrl", () => {
  const base = "https://m.media-amazon.com/images/M/MV5B@";
  it.each(["._V1_QL75_UX380_CR0,5,380,562_.jpg", "._V1_QL75_UY562_CR7,0,380,562_.jpg", "._V1_SX300.jpg", "._V1_.jpg"])(
    "asks for the whole poster, without the crop: %s",
    (suffix) => expect(upsizeAmazonPosterUrl(base + suffix)).toBe(`${base}._V1_UX1000.jpg`),
  );
  it("leaves other hosts alone", () => {
    expect(upsizeAmazonPosterUrl("https://x.example/a._V1_SX300.jpg")).toBe("https://x.example/a._V1_SX300.jpg");
  });
});
