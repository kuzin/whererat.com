import type { Metadata } from "next";
import Link from "next/link";
import versions from "../../../versions.json";
import { InfoPageShell, type InfoPageSection } from "@/components/layout/info-page";
import { RatMark, type RatPose } from "@/components/ui/rat-mark";
import { TmdbLogo } from "@/components/ui/tmdb-logo";

export const metadata: Metadata = {
  title: "About",
  description: "What WhereRat is, how sightings get in, where the movie data comes from, and how the site is built.",
  alternates: {
    canonical: "/about",
  },
};

const STEPS: { pose: RatPose; title: string; body: string }[] = [
  { pose: "look", title: "Someone spots a rat", body: "In the background, on the counter, or running the kitchen." },
  { pose: "run", title: "They send it in", body: "The title, how far in it happens, and what the rat is up to." },
  { pose: "stand", title: "A moderator checks it", body: "Approved sightings go live, with spoilers kept hidden." },
];

const sections: InfoPageSection[] = [
  {
    id: "what",
    title: "What WhereRat is",
    body: (
      <p>
        A catalog of rats, and other rodents, in movies and TV. Every sighting says when it happens and roughly how
        many there are. Anything that gives away the plot stays covered until you choose to see it.
      </p>
    ),
  },
  {
    id: "data",
    title: "Where the movie data comes from",
    body: (
      <>
        <p>
          Covers, header images, plots, cast, reviews, photos and related titles come from{" "}
          <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer" className="underline underline-offset-[3px]">
            TMDB
          </a>
          . Ratings and awards come from OMDb, videos play from YouTube, and moderators write the rat facts. Links out to
          IMDb and other sites are covered by those sites&rsquo; own terms.
        </p>
        <p className="flex items-center gap-4">
          <TmdbLogo className="size-12 shrink-0 text-stone-700 dark:text-stone-200" />
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </>
    ),
  },
  {
    id: "built",
    title: "How it’s built",
    body: (
      <>
        <p>
          The website runs on Next.js, React and TypeScript. The mobile app uses React Native and Expo. Both read from
          the same catalog.
        </p>
        <p>
          A lot of WhereRat was made with AI&rsquo;s help, from early ideas to code, copy and polish. A person decides
          what ships.
        </p>
      </>
    ),
  },
  {
    id: "accessibility",
    title: "Accessibility",
    body: (
      <p>
        The site should be readable, work with a keyboard, and never spoil a film by surprise. If something gets in
        your way, say so through any of the links at the bottom of the page.
      </p>
    ),
  },
  {
    id: "version",
    title: "Version",
    body: (
      <p className="tabular-nums">
        Web {versions.web} · API {versions.api}
      </p>
    ),
  },
];

export default function AboutPage() {
  return (
    <InfoPageShell
      rat="run"
      title="About"
      description="Somebody had to keep track of all the rats."
      lead={
        <>
          <ol className="wr-card grid divide-y divide-[var(--wr-divider)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {STEPS.map(({ pose, title, body }) => (
              <li key={title} className="p-5">
                <span className="flex h-9 items-end" aria-hidden>
                  <RatMark pose={pose} size={34} facing="right" />
                </span>
                <p className="mt-4 font-bold text-stone-950 dark:text-stone-50">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{body}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/guidelines"
            className="wr-card group mt-4 flex items-center justify-between gap-4 p-5 outline-none transition hover:border-[var(--wr-brand-mark)] focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          >
            <span>
              <span className="block font-bold text-stone-950 dark:text-stone-50">New here?</span>
              <span className="mt-1 block text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                See what counts as a sighting, and what doesn&rsquo;t.
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-orange-800 dark:text-orange-300">
              Guidelines
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </span>
          </Link>
        </>
      }
      sections={sections}
    />
  );
}
