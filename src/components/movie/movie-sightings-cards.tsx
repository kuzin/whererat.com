"use client";

import React from "react";
import Link from "next/link";
import { useState } from "react";
import { tabCardColors } from "@/lib/movie-tab-classes";
import {
  estimateRatsForAppearance,
  formatApproximateRatLine,
  formatContentWarningLabel,
  formatSightingEpisodeContext,
  formatSightingStartingTimeDisplay,
  getSightingCardHeadline,
  getSightingImageRefs,
  CONTENT_WARNING_OPTIONS,
  RODENT_TYPE_OPTIONS,
  type Sighting,
} from "@/lib/whererat";
import { SightingMarkdown } from "@/components/ui/sighting-markdown";
import { SightingImageCarousel } from "@/components/movie/sighting-image-carousel";
import { SightingRatPresenceVisual } from "@/components/movie/rat-presence-visual";

function trimNote(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Emoji plus a word, for the facts that aren't on every sighting. */
function MetaFact({ emoji, children }: { emoji: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <img src={`/openmoji/color/svg/${emoji}.svg`} alt="" width={20} height={20} aria-hidden />
      {children}
    </span>
  );
}

export function MovieSightingsCards({
  items,
  spoilerCountMovie,
  canEditSightings = false,
  editBasePath = "",
  isSeries = false,
  sortControl,
}: {
  items: Sighting[];
  /** Total flagged spoilers on this title (show toggle when > 0). */
  spoilerCountMovie: number;
  canEditSightings?: boolean;
  editBasePath?: string;
  isSeries?: boolean;
  /** Sits beside the spoiler switch. */
  sortControl?: React.ReactNode;
}) {
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());

  const toggleAll = () => {
    setRevealed(new Set());
    setShowSpoilers((prev) => !prev);
  };

  return (
    <>
      {spoilerCountMovie > 0 || sortControl ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {spoilerCountMovie > 0 ? (
            <button
              type="button"
              role="switch"
              aria-checked={showSpoilers}
              onClick={toggleAll}
              className="group inline-flex min-h-11 items-center gap-3 rounded-lg text-sm font-bold text-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent dark:text-stone-200"
            >
              <span
                aria-hidden
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${showSpoilers ? "bg-orange-600" : "bg-stone-500 dark:bg-stone-600"}`}
              >
                <span
                  className={`absolute left-1 top-1 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${showSpoilers ? "translate-x-5" : ""}`}
                />
              </span>
              <span>
                Show spoilers{" "}
                <span className="font-medium tabular-nums text-stone-600 dark:text-stone-400">({spoilerCountMovie})</span>
              </span>
            </button>
          ) : (
            <span aria-hidden />
          )}
          <div className="contents">{sortControl}</div>
        </div>
      ) : null}

      <div className="space-y-5">
        {items.map((sighting) => {
          const imageSlides = getSightingImageRefs(sighting);
          const curatorNote = trimNote(sighting.curatorNote);
          const hidden = sighting.spoiler && !showSpoilers && !revealed.has(sighting.id);
          const ratEstimate = estimateRatsForAppearance(sighting);
          const episodeContext = formatSightingEpisodeContext(sighting);
          const startingTimeLabel = formatSightingStartingTimeDisplay(sighting);
          const submitterCredit = trimNote(sighting.submitterName);
          const rodentTypes = sighting.rodentTypes ?? [];
          // The count already says "rats" or "mice"; name the animals only when it can't.
          const namedTypes = rodentTypes.length > 1 || rodentTypes[0] === "other" ? rodentTypes : [];
          const editHref =
            canEditSightings && editBasePath
              ? `${editBasePath}${editBasePath.includes("?") ? "&" : "?"}editSighting=${encodeURIComponent(sighting.id)}`
              : undefined;

          return (
            <article
              key={sighting.id}
              className={`overflow-hidden rounded-2xl border shadow-card ${tabCardColors()}`}
            >
              {!hidden && imageSlides.length > 0 ? <SightingImageCarousel slides={imageSlides} /> : null}
              <div className="p-5 sm:p-6">
                <div className={`flex items-start justify-between gap-3 ${hidden ? "sm:items-center" : ""}`}>
                  {hidden ? (
                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-3">
                      <div>
                        <h3 className="wr-title-card text-stone-950 dark:text-stone-50">Spoiler hidden</h3>
                        <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
                          This one gives away part of the plot.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRevealed((prev) => new Set(prev).add(sighting.id))}
                        className="wr-btn-ghost"
                        aria-label={`Show the spoiler ${startingTimeLabel} into the ${isSeries ? "episode" : "film"}`}
                      >
                        Show it
                      </button>
                    </div>
                  ) : (
                    <h3 className="wr-title-card min-w-0 text-stone-950 sm:text-2xl dark:text-stone-50">
                      {getSightingCardHeadline(sighting)}
                    </h3>
                  )}
                  {editHref ? (
                    <Link
                      href={editHref}
                      className="wr-btn-ghost h-10.5 w-10.5 shrink-0 px-0 py-0"
                      aria-label="Edit sighting"
                      title="Edit sighting"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                    </Link>
                  ) : null}
                </div>
                {hidden ? null : (
                  <SightingMarkdown
                    markdown={sighting.description}
                    className="mt-2 w-full min-w-0 max-w-none text-stone-700 dark:text-stone-300"
                  />
                )}
                {curatorNote && !hidden ? (
                  <div className="mt-4 border-l-2 border-orange-500 pl-3.5">
                    <p className="text-sm font-bold text-stone-800 dark:text-stone-200">Curator note</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{curatorNote}</p>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[var(--wr-divider)] pt-3 text-sm font-semibold text-stone-800 dark:text-stone-200">
                  <span className="tabular-nums">
                    {episodeContext ? `${episodeContext} · ` : null}
                    {startingTimeLabel} into {isSeries ? "episode" : "film"}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <SightingRatPresenceVisual estimatedCount={ratEstimate} className="-ml-2" />
                    {formatApproximateRatLine(ratEstimate, sighting.rodentTypes)}
                  </span>
                  {namedTypes.map((id) => {
                    const opt = RODENT_TYPE_OPTIONS.find((o) => o.id === id);
                    const label = id === "other" ? sighting.otherRodentLabel?.trim() : opt?.label;
                    return label ? (
                      <MetaFact key={id} emoji={id === "other" ? "270F" : (opt?.openmojiCode ?? "1F400")}>{label}</MetaFact>
                    ) : null;
                  })}
                  {(sighting.contentWarnings ?? []).map((id) => (
                    <MetaFact key={id} emoji={CONTENT_WARNING_OPTIONS.find((o) => o.id === id)?.openmojiCode ?? "26A0"}>
                      {formatContentWarningLabel(id, sighting.rodentTypes)}
                    </MetaFact>
                  ))}
                  {submitterCredit ? (
                    <span className="font-medium text-stone-600 sm:ml-auto dark:text-stone-400">
                      Spotted by {submitterCredit}
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
