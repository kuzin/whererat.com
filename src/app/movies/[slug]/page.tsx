import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getMoviePageVisuals } from "@/lib/movie-page-visuals";
import { RatMark } from "@/components/ui/rat-mark";
import { bannerShade } from "@/lib/banner-shade";
import { getMergedSightingsForMovie } from "@/lib/moderation-store";
import { MODERATOR_SESSION_COOKIE, parseModeratorSession } from "@/lib/auth";
import { applyMovieOverride, getDeletedMovieIds, getMovieOverride } from "@/lib/movie-edit-store";
import { MovieSightingsCards } from "@/components/movie/movie-sightings-cards";
import { MovieTabsShell } from "@/components/movie/movie-tabs-shell";
import { MovieRatviewsTab } from "@/components/movie/movie-ratviews-tab";
import { MovieRatlatedTab } from "@/components/movie/movie-ratlated-tab";
import { MovieRatMediaTab } from "@/components/movie/movie-rat-media-tab";
import { tabCardClass } from "@/lib/movie-tab-classes";
import { MovieSightingsPagingBar, MovieSightingsSortControl } from "@/components/movie/movie-sightings-toolbar";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import { AccentColorField } from "@/components/forms/accent-color-field";
import { ResyncButton, ResyncMenuButton } from "@/components/forms/resync-button";
import { PageHeader } from "@/components/layout/page-header";
import type { Action } from "@/components/ui/action-menu-row";
import { EditSightingForm } from "@/components/movie/edit-sighting-form";
import {
  deleteMovie,
  deleteSighting,
  resyncMovieFromImdb,
  updateMovieInfo,
  updateSightingInfo,
} from "./actions";
import {
  buildMovieSightingsPath,
  estimateRatsForAppearance,
  formatRuntimeMinutes,
  getImdbNameSearchUrl,
  getImdbTitleUrl,
  getMoviePath,
  parseMovieSightingsPageParam,
  parseMovieSightingsSortParam,
  prepareMovieSightingsView,
  getMovieSightingsSortOptions,
  splitImdbCreditSegments,
  rodentSwarmNoun,
  rodentSwarmNounPlural,
  type Movie,
} from "@/lib/whererat";
import { getCatalogMovieBySlug, getCatalogMovies } from "@/lib/movie-catalog";
import { getTitleShare } from "@/lib/title-share";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import { MoviePoster } from "@/components/movie/movie-poster";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const share = await getTitleShare(slug);
  if (!share) return {};

  const { title, description } = share;
  const path = getMoviePath(share.movie);

  // The share image comes from opengraph-image.tsx beside this page.
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "WhereRat", locale: "en_US", url: path, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

function trimMeta(value: string | undefined): string {
  return value?.trim() ?? "";
}

function readSeriesYearRange(snapshot: Record<string, unknown> | undefined): string | undefined {
  const raw =
    typeof snapshot?.Year === "string"
      ? snapshot.Year
      : typeof snapshot?.year === "string"
        ? snapshot.year
        : "";
  const cleaned = raw.trim();
  if (!cleaned) return undefined;
  return cleaned.replace("-", "–");
}

function readSeriesTotalSeasons(snapshot: Record<string, unknown> | undefined): number | undefined {
  const raw = snapshot?.totalSeasons ?? snapshot?.TotalSeasons;
  const n = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

function readSeriesTotalEpisodes(snapshot: Record<string, unknown> | undefined): number | undefined {
  const raw = snapshot?.totalEpisodes ?? snapshot?.TotalEpisodes ?? snapshot?.episodeCount;
  const n = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

// ---- Movie-page header icons + action builder ----

const TrashIcon = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4h6v2" />
  </svg>
);

const EditIcon = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const ExternalIcon = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

const PlusIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

function buildMovieHeader(opts: {
  slug: string;
  moviePath: string;
  movie: Movie;
  imdbTitleUrlResolved: string | null;
  canEditMovie: boolean;
  deleteMovie: (formData: FormData) => Promise<void>;
  resyncMovieFromImdb: (formData: FormData) => Promise<void>;
}): { actions: Action[]; primaryAction: { href: string; label: string; icon: ReactNode } } {
  const { slug, moviePath, movie, imdbTitleUrlResolved, canEditMovie, deleteMovie, resyncMovieFromImdb } = opts;
  // Ordered: most-used first (stays inline when overflow collapses).
  // Delete is intentionally LAST so it sits at the bottom of the dropdown.
  const actions: Action[] = [];

  if (canEditMovie) {
    actions.push({
      kind: "link",
      key: "edit",
      label: "Edit movie information",
      icon: EditIcon,
      href: `${moviePath}?editMovie=1`,
    });
    actions.push({
      kind: "custom",
      key: "resync",
      label: "Resync from IMDb",
      icon: null,
      iconNode: (
        <form action={resyncMovieFromImdb}>
          <input type="hidden" name="slug" value={slug} />
          <ResyncButton />
        </form>
      ),
      menuNode: (
        <form action={resyncMovieFromImdb} className="contents">
          <input type="hidden" name="slug" value={slug} />
          <ResyncMenuButton />
        </form>
      ),
    });
  }

  if (imdbTitleUrlResolved) {
    actions.push({
      kind: "link",
      key: "imdb",
      label: "Open on IMDb",
      icon: ExternalIcon,
      href: imdbTitleUrlResolved,
      external: true,
    });
  }

  if (canEditMovie) {
    // Destructive action — bottom of the flyout, danger styling.
    actions.push({
      kind: "confirm-form",
      key: "delete",
      label: "Delete movie",
      icon: TrashIcon,
      formAction: deleteMovie,
      hidden: { slug },
      confirmMessage: "Delete this movie? This cannot be undone.",
      danger: true,
    });
  }

  const primaryAction = {
    href: `/submit?for=${encodeURIComponent(movie.externalIds.imdb)}&title=${encodeURIComponent(movie.title)}&year=${encodeURIComponent(String(movie.releaseYear))}&poster=${encodeURIComponent(movie.posterUrl)}`,
    label: "Submit a sighting",
    icon: PlusIcon,
  };

  return { actions, primaryAction };
}

function movieHeroMetaLine(movie: Movie, isSeriesTitle: boolean): string | null {
  const parts: string[] = [];
  const syncSnapshot = movie.metadata.syncSnapshot as Record<string, unknown> | undefined;

  if (isSeriesTitle) {
    const yearRange = readSeriesYearRange(syncSnapshot) ?? String(movie.releaseYear);
    parts.push(yearRange);
    const totalSeasons = readSeriesTotalSeasons(syncSnapshot);
    const totalEpisodes = readSeriesTotalEpisodes(syncSnapshot);
    if (totalSeasons) {
      parts.push(`${totalSeasons} ${totalSeasons === 1 ? "season" : "seasons"}`);
    }
    if (totalEpisodes) {
      parts.push(`${totalEpisodes} ${totalEpisodes === 1 ? "episode" : "episodes"}`);
    }
  } else {
    if (Number.isFinite(movie.releaseYear) && movie.releaseYear > 0) {
      parts.push(String(movie.releaseYear));
    }
    if (Number.isFinite(movie.runtimeMinutes) && movie.runtimeMinutes > 0) {
      parts.push(`${movie.runtimeMinutes} min`);
    }
  }
  const rating = trimMeta(movie.metadata.rating);
  if (rating) parts.push(rating);
  if (parts.length === 0) return null;
  return parts.join(" · ");
}


function ImdbCreditsInline({ line }: { line: string }) {
  const segments = splitImdbCreditSegments(line);

  return (
    <>
      {segments.map((segment, index) => (
        <Fragment key={`${segment}-${index}`}>
          {index > 0 ? ", " : null}
          <a
            href={getImdbNameSearchUrl(segment)}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-stone-400 underline-offset-[3px] hover:decoration-current dark:decoration-stone-500"
          >
            {segment}
          </a>
        </Fragment>
      ))}
    </>
  );
}

/** Sample pixels with sharp (Node). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const RODENT_HIGHLIGHT_RE =
  /\b(rats?|ratty|rat-like|ratcatcher|mice|mouse|rodents?|gerbils?|hamsters?|squirrels?|voles?|beavers?|marmots?|guinea\s+pigs?|murine|vermin)\b/gi;

function highlightRodentWords(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let last = 0;
  RODENT_HIGHLIGHT_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RODENT_HIGHLIGHT_RE.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <mark
        key={match.index}
        className="rounded-lg bg-amber-200/70 px-0.5 text-amber-950 not-italic dark:bg-amber-500/30 dark:text-amber-200"
      >
        {match[0]}
      </mark>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length > 0 ? parts : text;
}

export async function generateStaticParams() {
  try {
    const allMovies = await getCatalogMovies();
    return allMovies.map((movie) => ({ slug: movie.slug }));
  } catch {
    // No DB available (e.g. CI build without DATABASE_URL) — skip pre-generation;
    // all slugs will be served dynamically at request time.
    return [];
  }
}

export async function MoviePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: SearchParams;
}) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const baseMovie = await getCatalogMovieBySlug(slug);

  if (!baseMovie) {
    notFound();
  }
  const deletedMovieIds = await getDeletedMovieIds();
  if (deletedMovieIds.has(baseMovie.id)) {
    notFound();
  }
  const movieOverride = await getMovieOverride(baseMovie.id);
  const movie = applyMovieOverride(baseMovie, movieOverride);
  const moviePath = getMoviePath(movie);
  const editMovie = single(query.editMovie) === "1";
  const editSightingId = single(query.editSighting)?.trim() ?? "";
  const cookieStore = await cookies();
  const moderatorSession = parseModeratorSession(
    cookieStore.get(MODERATOR_SESSION_COOKIE)?.value,
  );
  const canEditMovie = moderatorSession?.role === "owner";
  const canEditSightings = Boolean(moderatorSession);

  const sort = parseMovieSightingsSortParam(single(query.sort));
  const page = parseMovieSightingsPageParam(single(query.page));

  const movieSightings = await getMergedSightingsForMovie(movie.id);
  const isSeriesTitle = movieSightings.some((sighting) => sighting.imdbKind === "series");
  const allRodentTypes = [...new Set(movieSightings.flatMap((s) => s.rodentTypes ?? ["rat"]))];
  const rodentNoun = rodentSwarmNoun(allRodentTypes);
  const rodentNounPlural = rodentSwarmNounPlural(allRodentTypes);
  const allowedSorts = getMovieSightingsSortOptions(isSeriesTitle);
  const safeSort = allowedSorts.includes(sort) ? sort : "newest";
  const movieSpoilerCount = movieSightings.filter((s) => s.spoiler).length;
  const approxRatsInMovie = movieSightings.reduce(
    (sum, s) => sum + estimateRatsForAppearance(s),
    0,
  );
  const sightingsView = prepareMovieSightingsView({
    items: movieSightings,
    sort: safeSort,
    page,
    runtimeMinutes: movie.runtimeMinutes,
  });

  if (page !== sightingsView.safePage || safeSort !== sort) {
    redirect(
      buildMovieSightingsPath(moviePath, {
        sort: safeSort,
        page: sightingsView.safePage,
      }),
    );
  }

  const { pageSlice } = sightingsView;
  const sightingsBasePath = buildMovieSightingsPath(moviePath, {
    sort: safeSort,
    page: sightingsView.safePage,
  });
  const editingSighting = editSightingId
    ? movieSightings.find((item) => item.id === editSightingId)
    : undefined;
  const visuals = await getMoviePageVisuals(movie);
  const shade = bannerShade(visuals.palette?.accent);
  const heroMetaLine = movieHeroMetaLine(movie, isSeriesTitle);

  const sidebarDtClass = "text-stone-600 dark:text-stone-400";

  const director = trimMeta(movie.metadata.director);
  const originalLanguage = trimMeta(movie.metadata.originalLanguage);
  const countriesLine = movie.metadata.productionCountries
    .map((c) => c.trim())
    .filter(Boolean)
    .join(", ");
  const runtimeLabel = formatRuntimeMinutes(movie.runtimeMinutes);
  const certificate = trimMeta(movie.metadata.rating);
  const writers = trimMeta(movie.metadata.writers);
  const cast = trimMeta(movie.metadata.cast);
  const awards = trimMeta(movie.metadata.awards);
  const ratFacts = (movie.metadata.ratFacts ?? []).filter((f) => f.trim());
  const imdbReviews = movie.metadata.imdbReviews ?? [];
  const imdbRelated = movie.metadata.imdbRelated ?? [];
  const imdbVideos = movie.metadata.imdbVideos ?? [];
  const imdbImages = movie.metadata.imdbImages ?? [];
  const youtubeTrailerKey = typeof movie.metadata.youtubeTrailerKey === "string" ? movie.metadata.youtubeTrailerKey : undefined;
  // A poster can't fill a wide header, so those titles get a plain one in the poster's color.
  const bannerIsPoster =
    !visuals.bannerIsWidescreen ||
    visuals.bannerUrl === movie.posterUrl ||
    visuals.bannerUrl.startsWith("https://m.media-amazon.com/");
  const imdbRating = trimMeta(movie.metadata.imdbRating);
  const imdbVotes = trimMeta(movie.metadata.imdbVotes);
  const metascore = trimMeta(movie.metadata.metascore);
  const imdbTitleUrlResolved = getImdbTitleUrl(movie.externalIds.imdb);
  const hasDetailsSection = Boolean(
    runtimeLabel ||
    certificate ||
    imdbRating ||
    metascore ||
    writers ||
    director ||
    cast ||
    originalLanguage ||
    countriesLine ||
    awards,
  );

  return (
    <>
      <main
        className="wr-page-shell pt-10 pb-20"
      >
        {(() => {
          const { actions: headerActions, primaryAction: headerPrimary } = buildMovieHeader({
            slug,
            moviePath,
            movie,
            imdbTitleUrlResolved,
            canEditMovie,
            deleteMovie,
            resyncMovieFromImdb,
          });
          return (
            <PageHeader
              back={{ href: "/#catalog", label: "Catalog" }}
              actions={headerActions}
              primaryAction={headerPrimary}
              className="mb-0"
            />
          );
        })()}

        <section
          className="wr-card mt-6 overflow-hidden"
        >
          <div
            className="relative overflow-hidden bg-stone-900"
            style={{ backgroundImage: `linear-gradient(100deg, ${shade.from}, ${shade.to})` }}
          >
            {bannerIsPoster ? (
              <RatMark
                pose="stand"
                size={260}
                className="absolute -bottom-6 right-[6%] opacity-10 [--wr-brand-mark:white] max-sm:hidden"
              />
            ) : (
              <>
                <MoviePoster
                  decorative
                  src={visuals.bannerUrl}
                  alt={`${movie.title} theatrical backdrop (TMDB)`}
                  width={1280}
                  height={720}
                  className="absolute inset-0 h-full w-full object-cover object-[center_28%]"
                  priority
                  sizes="100vw"
                />
                {/* Dark at the left and bottom, where the text sits, so it reads on pale artwork too. */}
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(to_top,rgb(12_10_9/0.85),rgb(12_10_9/0.3)_70%,rgb(12_10_9/0.2)),linear-gradient(to_right,rgb(12_10_9/0.6),transparent_75%)]"
                />
              </>
            )}
            <div className={`relative flex flex-col justify-end p-4 pb-18 ${bannerIsPoster ? "min-h-56 pt-10 sm:min-h-64" : "min-h-72 sm:min-h-80"} sm:p-6 sm:pb-20 lg:p-10 lg:pb-22`}>
              <div className="flex max-w-3xl flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <h1
                    className="wr-title-page max-w-3xl text-white lg:text-5xl"
                  >
                    {movie.title}
                  </h1>
                  {heroMetaLine || imdbRating ? (
                    <p className="text-sm font-semibold text-stone-200 sm:text-base">
                      {/* Break between facts, never inside one ("TV-MA"). */}
                      {heroMetaLine?.split(" · ").map((fact, i) => (
                        <Fragment key={fact}>
                          {i > 0 ? " · " : null}
                          <span className="whitespace-nowrap">{fact}</span>
                        </Fragment>
                      ))}
                      {imdbRating ? (
                        <span className="whitespace-nowrap">
                          {heroMetaLine ? " · " : null}
                          <span aria-hidden>★</span>
                          <span className="sr-only">IMDb rating</span> {imdbRating}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                </div>
                {trimMeta(movie.metadata.tagline) ? (
                  <p
                    className="max-w-2xl text-base font-medium italic leading-relaxed text-stone-100"
                  >
                    &quot;{movie.metadata.tagline.trim()}&quot;
                  </p>
                ) : null}
                {movieSightings.length > 0 ? (
                  <p className="flex items-center gap-2.5 text-base font-bold text-white sm:text-lg">
                    <RatMark size={22} className="[--wr-brand-mark:currentColor]" />
                    <span>
                      {movieSightings.length} {movieSightings.length === 1 ? "sighting" : "sightings"}
                      {approxRatsInMovie > 0
                        ? `, ${approxRatsInMovie.toLocaleString("en-US")} ${(approxRatsInMovie === 1 ? rodentNoun : rodentNounPlural).toLowerCase()}`
                        : null}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <MovieTabsShell
            tabs={[
              { id: "sightings", label: "Sightings" },
              ...(ratFacts.length > 0 ? [{ id: "rat-facts", label: `${rodentNoun} facts` }] : []),
              { id: "rat-views", label: "Reviews" },
              { id: "rat-media", label: "Media" },
              { id: "ratlated", label: "Related" },
            ]}
            sidebarContent={
              <>
                <section className="flow-root">
                  <MoviePoster
                    title={movie.title}
                    src={movie.posterUrl}
                    alt={movie.posterAlt}
                    width={480}
                    height={720}
                    className="float-left mb-2 mr-4 aspect-[2/3] w-26 rounded-xl object-cover shadow-card sm:mr-6 sm:w-36 lg:float-none lg:mb-6 lg:mr-0 lg:w-full"
                  />
                  <div>
                    <h2 className="wr-title-card text-stone-950 dark:text-stone-50">The plot</h2>
                    <p className="mt-2 text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                      {movie.summary}
                    </p>
                    {movie.genres.length > 0 ? (
                      <p className="mt-3 text-sm font-semibold text-stone-600 dark:text-stone-400">
                        {movie.genres.join(", ")}
                      </p>
                    ) : null}
                  </div>
                </section>
                {hasDetailsSection ? (
                  <section className="border-t border-[var(--wr-divider)] pt-6">
                    <h2 className="wr-title-card text-stone-950 dark:text-stone-50">Details</h2>
                    <dl className="mt-3 text-sm leading-relaxed text-stone-900 dark:text-stone-100 [&>div]:grid [&>div]:grid-cols-[5.5rem_minmax(0,1fr)] [&>div]:gap-3 [&>div]:py-1.5">
                      {/* A movie's runtime and rating are already in the header. */}
                      {isSeriesTitle && runtimeLabel ? (
                        <div>
                          <dt className={sidebarDtClass}>Episode</dt>
                          <dd>{runtimeLabel}</dd>
                        </div>
                      ) : null}
                      {imdbRating ? (
                        <div>
                          <dt className={sidebarDtClass}>IMDb</dt>
                          <dd>
                            <a
                              href={imdbTitleUrlResolved}
                              target="_blank"
                              rel="noreferrer"
                              className="underline decoration-stone-400 underline-offset-[3px] hover:decoration-current dark:decoration-stone-500"
                            >
                              {imdbRating}/10{imdbVotes ? ` (${imdbVotes} votes)` : null}
                            </a>
                          </dd>
                        </div>
                      ) : null}
                      {metascore ? (
                        <div>
                          <dt className={sidebarDtClass}>Metacritic</dt>
                          <dd>
                            {metascore}/100
                          </dd>
                        </div>
                      ) : null}
                      {director ? (
                        <div>
                          <dt className={sidebarDtClass}>Director</dt>
                          <dd>
                            <ImdbCreditsInline line={director} />
                          </dd>
                        </div>
                      ) : null}
                      {writers ? (
                        <div>
                          <dt className={sidebarDtClass}>Writers</dt>
                          <dd>
                            <ImdbCreditsInline line={writers} />
                          </dd>
                        </div>
                      ) : null}
                      {cast ? (
                        <div>
                          <dt className={sidebarDtClass}>Cast</dt>
                          <dd>
                            <ImdbCreditsInline line={cast} />
                          </dd>
                        </div>
                      ) : null}
                      {originalLanguage ? (
                        <div>
                          <dt className={sidebarDtClass}>Language</dt>
                          <dd>{originalLanguage}</dd>
                        </div>
                      ) : null}
                      {countriesLine ? (
                        <div>
                          <dt className={sidebarDtClass}>Countries</dt>
                          <dd>
                            {countriesLine}
                          </dd>
                        </div>
                      ) : null}
                      {awards ? (
                        <div>
                          <dt className={sidebarDtClass}>Awards</dt>
                          <dd>
                            {awards}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </section>
                ) : null}
                <RatMark pose="sniff" size={28} facing="left" className="self-end" />
              </>
            }
          >
            {/* Panel 0 — On-screen Rats */}
            <div>
              <h2 className="sr-only">Sightings</h2>

              <div>
                {movieSightings.length === 0 ? (
                  <EmptyState title={<>No rat sightings catalogued yet</>} action={<Link
                      href={`/submit?for=${encodeURIComponent(movie.externalIds.imdb)}&title=${encodeURIComponent(movie.title)}&year=${encodeURIComponent(String(movie.releaseYear))}&poster=${encodeURIComponent(movie.posterUrl)}`}
                      className="mt-6 inline-flex wr-btn-primary"
                    >
                      Submit a sighting
                    </Link>}>
                    Seen one? Send it in, and it goes live once a moderator approves it.
                  </EmptyState>
                ) : null}

                {movieSightings.length > 0 ? (
                  <MovieSightingsCards
                    items={pageSlice}
                    spoilerCountMovie={movieSpoilerCount}
                    canEditSightings={canEditSightings}
                    editBasePath={sightingsBasePath}
                    isSeries={isSeriesTitle}
                    sortControl={
                      movieSightings.length > 1 ? (
                        <MovieSightingsSortControl
                          moviePath={moviePath}
                          sort={safeSort}
                          isSeries={isSeriesTitle}
                          sortLabelRats={`Most ${rodentNounPlural.toLowerCase()} (est.)`}
                        />
                      ) : undefined
                    }
                  />
                ) : null}
              </div>

              {movieSightings.length > 0 ? (
                <MovieSightingsPagingBar
                  moviePath={moviePath}
                  sort={safeSort}
                  safePage={sightingsView.safePage}
                  pageCount={sightingsView.pageCount}
                  totalCount={sightingsView.totalCount}
                />
              ) : null}
            </div>

            {/* Panel 1 — Rat Facts (conditional, must match tab condition) */}
            {ratFacts.length > 0 ? (
              <div>
                <h2 className="sr-only">{rodentNoun} facts</h2>
                <div className="space-y-3">
                  {ratFacts.map((fact, i) => (
                    <div key={i} className={tabCardClass()}>
                      <p className="leading-relaxed text-stone-800 dark:text-stone-200">
                        {highlightRodentWords(fact)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Panel 2 — Reviews */}
            <MovieRatviewsTab
              reviews={imdbReviews}
            />

            {/* Panel 3 — Media */}
            <MovieRatMediaTab
              videos={imdbVideos}
              images={imdbImages}
              youtubeTrailerKey={youtubeTrailerKey}
            />

            {/* Panel 4 — Related */}
            <MovieRatlatedTab
              titles={imdbRelated}
            />
          </MovieTabsShell>
        </section>

        {editMovie && canEditMovie ? (
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-6">
            <div className={`flex flex-col w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--wr-card-border)] shadow-overlay bg-white dark:border-white/20 dark:bg-stone-900`} style={{ maxHeight: "min(92dvh, calc(100dvh - 3rem))" }}>
              {/* Sticky header */}
              <div className={`shrink-0 flex items-center gap-3 border-b px-5 py-4 sm:px-6 sm:py-5 border-stone-900/10 dark:border-white/10`}>
                <h2 className="min-w-0 flex-1 truncate wr-title-sm text-stone-950 dark:text-stone-100">
                  Edit movie
                </h2>
                <Link
                  href={moviePath}
                  aria-label="Close"
                  title="Close"
                  className="wr-btn-ghost inline-flex h-9 w-9 shrink-0 items-center justify-center px-0 py-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-4" aria-hidden="true">
                    <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
                  </svg>
                </Link>
              </div>

              {/* Scrollable body */}
              <div className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto px-5 sm:px-6">
                {(() => {
                  const syncSnapshot = movie.metadata.syncSnapshot as Record<string, unknown> | undefined;
                  return (
                    <form id="edit-movie-form" action={updateMovieInfo} className="py-5 grid gap-4">
                      <input type="hidden" name="slug" value={slug} />
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Title
                        <input name="title" required defaultValue={movie.title} className="wr-input" />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Release year
                          <input name="releaseYear" type="number" defaultValue={movie.releaseYear} className="wr-input" />
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Runtime (minutes)
                          <input name="runtimeMinutes" type="number" defaultValue={movie.runtimeMinutes} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.runtimeMinutes ?? "").trim();
                            const currentVal = String(movie.runtimeMinutes ?? "");
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                      </div>
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Genres (comma-separated)
                        <input name="genres" defaultValue={movie.genres.join(", ")} className="wr-input" />
                      </label>
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Summary
                        <textarea name="summary" rows={4} defaultValue={movie.summary} className="wr-input h-auto min-h-[7rem] py-3 leading-relaxed" />
                      </label>
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Poster image URL
                        <input name="posterUrl" defaultValue={movie.posterUrl} className="wr-input" />
                      </label>
                      <div className="flex flex-col gap-1 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Current hero banner URL
                        <p className="break-all rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-normal text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                          {visuals.bannerUrl}
                        </p>
                        <span className="text-xs font-normal text-stone-600 dark:text-stone-400">
                          Resynced {movie.metadata.lastSyncedAt ?? "never"}
                        </span>
                      </div>
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Tagline
                        <input name="tagline" defaultValue={movie.metadata.tagline} className="wr-input" />
                      </label>
                      <div className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Accent color
                        <AccentColorField
                          autoAccent={visuals.syncedPalette?.accent ?? "#b45309"}
                          currentOverride={movie.metadata.overrideAccent ?? ""}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Certificate
                          <input name="rating" defaultValue={movie.metadata.rating} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.rating ?? "").trim();
                            const currentVal = String(movie.metadata.rating ?? "").trim();
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Director
                          <input name="director" defaultValue={movie.metadata.director} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.director ?? "").trim();
                            const currentVal = String(movie.metadata.director ?? "").trim();
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Writers
                          <input name="writers" defaultValue={movie.metadata.writers} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.writers ?? "").trim();
                            const currentVal = String(movie.metadata.writers ?? "").trim();
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Cast (top billed)
                          <input name="cast" defaultValue={movie.metadata.cast} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.cast ?? "").trim();
                            const currentVal = String(movie.metadata.cast ?? "").trim();
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          IMDb score
                          <input name="imdbRating" defaultValue={movie.metadata.imdbRating} className="wr-input" />
                          {(() => {
                            const syncedVal = String(syncSnapshot?.imdbRating ?? "").trim();
                            const currentVal = String(movie.metadata.imdbRating ?? "").trim();
                            return syncedVal && syncedVal !== currentVal ? (
                              <span className="text-xs text-stone-600 dark:text-stone-400">Synced: {syncedVal}</span>
                            ) : null;
                          })()}
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          IMDb votes
                          <input name="imdbVotes" defaultValue={movie.metadata.imdbVotes} className="wr-input" />
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Metascore
                          <input name="metascore" defaultValue={movie.metadata.metascore} className="wr-input" />
                        </label>
                      </div>
                      <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                        Awards / honors
                        <input name="awards" defaultValue={movie.metadata.awards} className="wr-input" />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Language
                          <input name="originalLanguage" defaultValue={movie.metadata.originalLanguage} className="wr-input" />
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                          Countries (comma-separated)
                          <input name="countries" defaultValue={movie.metadata.productionCountries.join(", ")} className="wr-input" />
                        </label>
                      </div>
                    </form>
                  );
                })()}
              </div>

              {/* Sticky footer */}
              <div className={`shrink-0 flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:justify-end sm:px-6 border-stone-900/10 dark:border-white/10`}>
                <button form="edit-movie-form" type="submit" className="wr-btn-primary">
                  Save movie info
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {editingSighting && canEditSightings ? (
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-6">
            <div className={`flex flex-col w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--wr-card-border)] shadow-overlay bg-white dark:border-white/20 dark:bg-stone-900`} style={{ maxHeight: "min(92dvh, 92vh)" }}>
              {/* Sticky header */}
              <div className={`shrink-0 flex items-center gap-3 border-b px-5 py-4 sm:px-6 sm:py-5 border-stone-900/10 dark:border-white/10`}>
                <h2 className="min-w-0 flex-1 truncate wr-title-sm text-stone-950 dark:text-stone-100">
                  Edit sighting
                </h2>
                <Link
                  href={sightingsBasePath}
                  className="wr-btn-ghost inline-flex h-9 w-9 shrink-0 items-center justify-center px-0 py-0"
                  aria-label="Close"
                  title="Close"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-4" aria-hidden="true">
                    <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
                  </svg>
                </Link>
              </div>

              {/* Scrollable body */}
              <div className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto px-5 sm:px-6">
                <EditSightingForm
                  formId="edit-sighting-form"
                  sighting={editingSighting}
                  slug={slug}
                  returnTo={sightingsBasePath}
                  isSeriesTitle={isSeriesTitle}
                  updateAction={updateSightingInfo}
                  deleteAction={deleteSighting}
                  movieIdentity={
                    editingSighting.id.startsWith("queue-")
                      ? { movieTitle: movie.title, imdbId: movie.externalIds.imdb }
                      : undefined
                  }
                />
              </div>

              {/* Sticky footer */}
              <div className={`shrink-0 flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:justify-end sm:px-6 border-stone-900/10 dark:border-white/10`}>
                <ConfirmSubmitButton
                  confirmMessage="Delete this sighting? This cannot be undone."
                  type="submit"
                  form="edit-sighting-form"
                  formAction={deleteSighting}
                  className="wr-btn bg-red-100 text-red-900 dark:border-red-400/20 dark:bg-red-950/40 dark:text-red-100"
                >
                  Delete sighting
                </ConfirmSubmitButton>
                <button form="edit-sighting-form" type="submit" className="wr-btn-primary">
                  Save sighting
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </>
  );
}

export default async function MoviesRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: SearchParams;
}) {
  const { slug } = await params;
  const baseMovie = await getCatalogMovieBySlug(slug);
  if (!baseMovie) notFound();
  const type = (baseMovie.metadata.syncSnapshot as Record<string, unknown> | undefined)?.Type;
  if (type === "series") redirect(`/shows/${slug}`);
  return <MoviePage params={params} searchParams={searchParams} />;
}
