"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { StatusPage } from "@/components/layout/status-page";
import { MoviePoster } from "@/components/movie/movie-poster";
import { RatMark } from "@/components/ui/rat-mark";
import { readReceipt, type SubmissionReceipt } from "./submission-receipt";

const noChanges = () => () => {};

/** What replaces the form once a sighting is saved. `movie` is set when the title is in the catalog. */
export function SubmitSuccess({
  published,
  movie,
}: {
  published: boolean;
  movie?: { slug: string; imdbId?: string };
}) {
  const stored = useSyncExternalStore(noChanges, readReceipt, () => null);
  const receipt = stored ? (JSON.parse(stored) as SubmissionReceipt) : undefined;

  const title = published ? "Sighting published" : "Sighting sent";
  const message = published
    ? "It’s live on the site now."
    : `Thanks! A moderator will check it before it goes live.${receipt?.hasEmail ? " We’ll email you when that’s done." : ""}`;
  const actions = (
    <>
      <Link href="/submit" className="wr-btn-primary">
        Submit another
      </Link>
      {published && movie ? (
        <Link href={`/movies/${movie.slug}`} className="wr-btn-ghost">
          See it on the site
        </Link>
      ) : movie?.imdbId ? (
        <Link href={`/submit?for=${movie.imdbId}`} className="wr-btn-ghost">
          Another from this title
        </Link>
      ) : (
        <Link href="/" className="wr-btn-ghost">
          Browse sightings
        </Link>
      )}
    </>
  );

  // Opened in another tab, or storage is off.
  if (!receipt) {
    return (
      <StatusPage title={title} actions={actions} pose="stand">
        {message}
      </StatusPage>
    );
  }

  return (
    <main className="wr-page-shell flex flex-1 flex-col justify-center py-16">
      <div className="wr-card relative mx-auto w-full max-w-3xl">
        <RatMark pose="stand" size={48} className="absolute bottom-full right-8 -mb-0.5 sm:right-12" />
        <div className="grid grid-cols-[6rem_1fr] gap-x-5 gap-y-6 p-5 sm:grid-cols-[15rem_1fr] sm:gap-x-10 sm:p-6">
          <MoviePoster
            src={receipt.posterUrl}
            alt=""
            width={480}
            height={720}
            sizes="(min-width: 640px) 240px, 96px"
            className="aspect-[2/3] w-full rounded-xl object-cover"
          />
          <div className="contents sm:flex sm:min-w-0 sm:flex-col sm:justify-between sm:gap-8 sm:py-4 sm:pr-4">
            <div className="min-w-0 self-center sm:self-auto">
              <h1 className="wr-title-page text-stone-950 dark:text-stone-50">{title}</h1>
              <p className="mt-2 leading-relaxed text-stone-700 sm:mt-3 dark:text-stone-300">{message}</p>
            </div>
            <div className="col-span-2 min-w-0 border-t border-[var(--wr-divider)] pt-5">
              <p className="wr-title-card break-words text-stone-950 dark:text-stone-50">{receipt.sightingTitle}</p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-stone-600 dark:text-stone-300">
                <span className="block font-bold text-stone-800 dark:text-stone-100">{receipt.movieTitle}</span>
                {receipt.facts}
              </p>
            </div>
            <div className="col-span-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div>
          </div>
        </div>
      </div>
    </main>
  );
}
