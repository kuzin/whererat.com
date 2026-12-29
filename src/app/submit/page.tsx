import { cookies } from "next/headers";
import type { Metadata } from "next";
import {
  canAutoApproveSubmissions,
  MODERATOR_SESSION_COOKIE,
  parseModeratorSession,
} from "@/lib/auth";
import { getCatalogMovieByImdbId } from "@/lib/movie-catalog";
import { submitSighting } from "./actions";
import { SubmitForm } from "./submit-form";
import { RatMark } from "@/components/ui/rat-mark";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorNotice } from "@/components/ui/notice";
import Link from "next/link";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Submit a Rodent Sighting",
  description:
    "Submit a new rat sighting with movie match, timestamp, spoiler flag, and optional screenshot.",
  alternates: {
    canonical: "/submit",
  },
};

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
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

export default async function SubmitPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const params = searchParams ? await searchParams : {};
  const status = single(params.status);

  const forImdbId = single(params.for)?.trim();
  const forTitle = single(params.title)?.trim();
  const forYear = single(params.year)?.trim();
  const forPoster = single(params.poster)?.trim();
  const catalogMovie = forImdbId ? await getCatalogMovieByImdbId(forImdbId) : undefined;
  const syncSnapshot = catalogMovie?.metadata.syncSnapshot as Record<string, unknown> | undefined;
  const isCatalogSeries =
    typeof syncSnapshot?.Type === "string" &&
    syncSnapshot.Type.trim().toLowerCase() === "series";
  const initialMovie = forImdbId
    ? {
      imdbId: forImdbId,
      title: catalogMovie?.title ?? forTitle ?? "",
      year: String(catalogMovie?.releaseYear ?? forYear ?? ""),
      yearRange: isCatalogSeries ? readSeriesYearRange(syncSnapshot) : undefined,
      posterUrl: catalogMovie?.posterUrl ?? forPoster ?? "",
      kind: isCatalogSeries ? ("series" as const) : ("movie" as const),
      runtime: isCatalogSeries
        ? undefined
        : catalogMovie?.runtimeMinutes
          ? `${catalogMovie.runtimeMinutes} min`
          : undefined,
      rating: catalogMovie?.metadata.rating || undefined,
      imdbRating: catalogMovie?.metadata.imdbRating || undefined,
      totalSeasons: isCatalogSeries ? readSeriesTotalSeasons(syncSnapshot) : undefined,
      totalEpisodes: isCatalogSeries ? readSeriesTotalEpisodes(syncSnapshot) : undefined,
    }
    : undefined;

  const cookieStore = await cookies();
  const moderatorSession = parseModeratorSession(
    cookieStore.get(MODERATOR_SESSION_COOKIE)?.value,
  );
  const canAutoApprove = canAutoApproveSubmissions(moderatorSession);

  return (
    <main className="wr-page-shell pt-10 pb-20">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Submit a rodent sighting"
          description={
            <>
              Pick the movie, mark where it happens, and describe what you saw. Moderators review every
              submission before it goes live.{" "}
              <Link
                href="/guidelines"
                className="font-semibold text-orange-800 underline underline-offset-2 hover:text-orange-950 dark:text-orange-300 dark:hover:text-orange-200"
              >
                Read the guidelines
              </Link>
            </>
          }
        />

        <div className="wr-card relative p-5 sm:p-8">
          <RatMark pose="sniff" size={30} facing="left" className="absolute bottom-full right-6 -mb-0.5 sm:right-10" />
          {status === "no-imdb" ? (
            <ErrorNotice title="Pick the movie or show from the search" className="mb-6">
              Typing the title isn’t enough: choosing it from the results tells us exactly which one you mean.
            </ErrorNotice>
          ) : null}
          {status === "rate-limited" ? (
            <ErrorNotice title="That’s a lot of rats at once" className="mb-6">
              You can send five sightings an hour. Please wait a while, then try again.
            </ErrorNotice>
          ) : null}
          <SubmitForm
            submitAction={submitSighting}
            canAutoApprove={canAutoApprove}
            moderatorName={moderatorSession?.name}
            loggedInName={moderatorSession?.name}
            loggedInEmail={moderatorSession?.email}
            initialMovie={initialMovie}
          />
        </div>
      </div>
    </main>
  );
}
