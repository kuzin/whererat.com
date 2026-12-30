import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { RatMark } from "@/components/ui/rat-mark";
import type { Movie } from "@/lib/whererat";

/** What replaces the form once a sighting is saved. */
export function SubmitSuccess({ published, movie }: { published: boolean; movie?: Movie }) {
  const imdbId = movie?.externalIds.imdb;
  return (
    <main className="wr-page-shell pt-10 pb-20">
      <div className="mx-auto max-w-3xl">
        <PageHeader title={published ? "Sighting published" : "Sighting sent"} />
        <div className="wr-card flex flex-col gap-6 p-5 sm:flex-row sm:items-start sm:p-8">
          <RatMark pose="stand" size={72} className="shrink-0" />
          <div className="min-w-0">
            <div role="status">
              <p className="wr-title-section text-stone-950 dark:text-stone-50">
                {published ? "It’s live on the site now" : "Thanks! A moderator will take a look"}
              </p>
              {published ? null : (
                <p className="mt-2 leading-relaxed text-stone-700 dark:text-stone-300">
                  Your sighting{movie ? <> from <strong>{movie.title}</strong></> : null} goes live once it’s approved.
                  If you left an email address, we’ll let you know either way.
                </p>
              )}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/submit" className="wr-btn-primary">
                Submit another
              </Link>
              {imdbId ? (
                <Link href={`/submit?for=${imdbId}`} className="wr-btn-ghost">
                  Another from this title
                </Link>
              ) : null}
              <Link href={movie ? `/movies/${movie.slug}` : "/"} className="wr-btn-ghost">
                {movie ? "See its page" : "Browse sightings"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
