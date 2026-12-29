"use client";

import React from "react";
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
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

/** Strip markdown-ish syntax for length / wrap simulation only. */
function spoilerPlainBodyForMeasure(markdown: string): string {
  return (
    markdown
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`]+`/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[#>*_~|`-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

const MAX_HEADLINE_PLACEHOLDER_LINES = 14;
const MAX_BODY_PLACEHOLDER_LINES = 28;

function capLineWidths(widths: number[], maxLines: number, maxWidth: number): number[] {
  const capped = widths.slice(0, maxLines);
  return capped.map((w) => Math.min(Math.max(16, w), maxWidth));
}

/** Word-wrap to match how text would break for a given max width and canvas font. */
function canvasWrapLineWidths(text: string, font: string, maxWidthPx: number): number[] {
  if (typeof document === "undefined" || maxWidthPx < 8) return [];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.font = font;

  const widths: number[] = [];

  const pushLine = (line: string) => {
    const t = line.trim();
    if (t.length > 0) widths.push(ctx.measureText(t).width);
  };

  const breakLongToken = (token: string): string[] => {
    const parts: string[] = [];
    let chunk = "";
    for (const ch of token) {
      const next = chunk + ch;
      if (ctx.measureText(next).width <= maxWidthPx) {
        chunk = next;
      } else {
        if (chunk) parts.push(chunk);
        chunk = ch;
      }
    }
    if (chunk) parts.push(chunk);
    return parts;
  };

  const words = text.split(/\s+/).filter(Boolean);
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidthPx) {
      line = candidate;
      continue;
    }
    if (line) pushLine(line);
    line = "";
    if (ctx.measureText(word).width <= maxWidthPx) {
      line = word;
    } else {
      const pieces = breakLongToken(word);
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i]!;
        if (i < pieces.length - 1) pushLine(p);
        else line = p;
      }
    }
  }
  if (line) pushLine(line);
  return widths;
}

// palette-aware: passed as inline style so we can use CSS vars
const spoilerBarStyle = {
  backgroundColor: "color-mix(in srgb, var(--movie-accent, rgb(120 113 108)) 18%, rgb(120 113 108 / 0.45))",
} as React.CSSProperties;
const bodyLineClass =
  "h-[0.55em] min-h-[11px] max-h-[17px] shrink-0 rounded-full";
const headlineRowClass =
  "h-[0.76em] min-h-[1.0625rem] max-h-[1.5rem] shrink-0 rounded-full";

/** Solid pill bars sized to approximate real headline + description line lengths. */
function SpoilerPlaceholderCopy({
  headline,
  descriptionMarkdown,
}: {
  headline: string;
  descriptionMarkdown: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const headFontProbeRef = useRef<HTMLSpanElement>(null);
  const bodyFontProbeRef = useRef<HTMLSpanElement>(null);
  const [lineWidths, setLineWidths] = useState<{
    headline: number[];
    body: number[];
  } | null>(null);

  const plainBody = useMemo(
    () => spoilerPlainBodyForMeasure(descriptionMarkdown),
    [descriptionMarkdown],
  );

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    const headProbe = headFontProbeRef.current;
    const bodyProbe = bodyFontProbeRef.current;
    if (!wrap || !headProbe || !bodyProbe) return;
    const cw = wrap.clientWidth;
    if (cw < 8) return;
    const headFont = getComputedStyle(headProbe).font;
    const bodyFont = getComputedStyle(bodyProbe).font;
    const headText = headline.trim() || "—";
    const h = capLineWidths(
      canvasWrapLineWidths(headText, headFont, cw),
      MAX_HEADLINE_PLACEHOLDER_LINES,
      cw,
    );
    const bPlain = plainBody.trim();
    const b = bPlain
      ? capLineWidths(canvasWrapLineWidths(bPlain, bodyFont, cw), MAX_BODY_PLACEHOLDER_LINES, cw)
      : [];
    setLineWidths({ headline: h.length > 0 ? h : [Math.min(cw, 120)], body: b });
  }, [headline, plainBody]);

  useLayoutEffect(() => {
    measure();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [measure]);

  const fallbackHeadCh = Math.min(46, Math.max(8, Math.round(headline.trim().length * 0.58)));
  const fallbackBodyCh = Math.min(58, Math.max(18, Math.round(plainBody.trim().length * 0.42)));

  const headW = lineWidths?.headline;
  const bodyW = lineWidths?.body;

  return (
    <div ref={wrapRef} className="relative w-full min-w-0 select-none" aria-hidden>
      <span
        ref={headFontProbeRef}
        className="wr-display pointer-events-none absolute top-0 left-0 -z-10 text-2xl font-semibold leading-snug opacity-0"
        aria-hidden
      >
        Hg
      </span>
      <span
        ref={bodyFontProbeRef}
        className="pointer-events-none absolute top-0 left-0 -z-10 text-base leading-relaxed text-stone-700 opacity-0 dark:text-stone-300"
        aria-hidden
      >
        Hg
      </span>

      <div className="w-full space-y-[0.5em]">
        <div className="flex w-full min-w-0 flex-col gap-[0.35em]">
          {(headW ?? [null]).map((w, i) => (
            <div
              key={`h-${i}`}
              className={headlineRowClass}
              style={{
                ...spoilerBarStyle,
                ...(w != null
                  ? { width: `${Math.round(w)}px`, maxWidth: "100%" }
                  : { width: `${fallbackHeadCh}ch`, maxWidth: "100%" }),
              }}
            />
          ))}
        </div>

        {plainBody.trim().length > 0 ? (
          <div className="flex w-full min-w-0 flex-col gap-1.5 pt-0.5">
            {(bodyW ?? [null, null, null]).map((w, i) => (
              <div
                key={`b-${i}`}
                className={bodyLineClass}
                style={{
                  ...spoilerBarStyle,
                  ...(w != null
                    ? { width: `${Math.round(w)}px`, maxWidth: "100%" }
                    : {
                      width:
                        i === 2
                          ? `min(100%, ${Math.max(14, Math.round(fallbackBodyCh * 0.62))}ch)`
                          : `min(100%, ${fallbackBodyCh}ch)`,
                      maxWidth: "100%",
                    }),
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function MovieSightingsCards({
  items,
  palette,
  spoilerCountMovie,
  canEditSightings = false,
  editBasePath = "",
  isSeries = false,
}: {
  items: Sighting[];
  palette: boolean;
  /** Total flagged spoilers on this title (show toggle when > 0). */
  spoilerCountMovie: number;
  canEditSightings?: boolean;
  editBasePath?: string;
  isSeries?: boolean;
}) {
  const [showSpoilers, setShowSpoilers] = useState(false);

  const showSpoilerToggle = spoilerCountMovie > 0;

  const panelSkin = tabCardColors(palette);

  const chipColors = palette
    ? "border-transparent bg-[color-mix(in_srgb,var(--movie-accent)_10%,rgb(255_253_248))] text-[color-mix(in_srgb,var(--movie-accent)_85%,rgb(20_8_2))] dark:bg-[color-mix(in_srgb,var(--movie-accent)_18%,rgb(18_12_8))] dark:text-[color-mix(in_srgb,var(--movie-accent)_60%,rgb(254_243_220))]"
    : "";

  const toggleSkin = palette
    ? "border-[var(--wr-card-border)] bg-[color-mix(in_srgb,var(--movie-column-wash)_68%,rgb(253_251_246))] dark:bg-[color-mix(in_srgb,var(--movie-accent)_40%,rgb(26_20_14))] dark:text-stone-100"
    : "border-[var(--wr-card-border)] bg-[var(--wr-surface-cream-muted)]";

  return (
    <>
      {showSpoilerToggle ? (
        <div
          className={`my-6 flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 sm:px-5 ${toggleSkin}`}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
              {spoilerCountMovie === 1 ? "1 sighting contains" : `${spoilerCountMovie} sightings contain`} spoilers
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Titles, descriptions, and images are hidden until you reveal them.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showSpoilers}
            aria-label={showSpoilers ? "Hide spoilers" : "Show spoilers"}
            onClick={() => setShowSpoilers((prev) => !prev)}
            className={`relative inline-flex h-8 w-[3.25rem] shrink-0 items-center rounded-full border transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out active:scale-[0.94] motion-reduce:duration-150 motion-reduce:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color-mix(in_srgb,var(--movie-accent,#ea580c)_75%,white)] ${showSpoilers
              ? "border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_88%,#000)] bg-[color-mix(in_srgb,var(--movie-accent,#ea580c)_80%,white)] dark:border-[color-mix(in_srgb,var(--movie-accent,#ea580c)_78%,white)] dark:bg-[color-mix(in_srgb,var(--movie-accent,#ea580c)_78%,white)]"
              : "border-transparent bg-[color-mix(in_srgb,rgb(120_113_108)_40%,rgb(255_253_248))] dark:bg-stone-600"
              }`}
          >
            <span
              className={`pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-white shadow-md ring-1 ring-stone-900/10 will-change-transform motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.34,1.28,0.64,1)] motion-reduce:duration-150 dark:ring-white/10 ${showSpoilers ? "translate-x-[1.35rem]" : "translate-x-0"
                }`}
            />
            <span className="sr-only">
              {showSpoilers ? "Spoilers visible; press to hide." : "Spoilers hidden; press to show."}
            </span>
          </button>
        </div>
      ) : null}

      <div className="space-y-6 md:space-y-8">
        {items.map((sighting) => {
          const imageSlides = getSightingImageRefs(sighting);
          const hasCarousel = imageSlides.length > 0;
          const curatorNote = trimNote(sighting.curatorNote);
          const blackoutSpoiler = sighting.spoiler && !showSpoilers;
          const headlineText = getSightingCardHeadline(sighting);
          const startingTimeLabel = formatSightingStartingTimeDisplay(sighting);
          const ratEstimate = estimateRatsForAppearance(sighting);
          const episodeContext = formatSightingEpisodeContext(sighting);
          const submitterCredit = trimNote(sighting.submitterName);
          const submittedByLine = submitterCredit ? (
            <p className="pt-0.5 text-left text-xs text-stone-600 dark:text-stone-400">
              Submitted by{" "}
              <span className="font-semibold text-stone-700 dark:text-stone-300">{submitterCredit}</span>
            </p>
          ) : null;
          const editHref =
            canEditSightings && editBasePath
              ? `${editBasePath}${editBasePath.includes("?") ? "&" : "?"}editSighting=${encodeURIComponent(sighting.id)}`
              : undefined;

          return (
            <article
              key={sighting.id}
              className={`overflow-hidden rounded-2xl border shadow-card ${panelSkin}`}
            >
              {hasCarousel ? (
                <SightingImageCarousel
                  slides={imageSlides}
                  spoilerHidden={blackoutSpoiler}
                />
              ) : null}
              <div
                className={`p-5 sm:p-6 md:p-7 ${hasCarousel ? "" : "pt-6 sm:pt-7"}`}
              >
                <div className="relative flex flex-col gap-3">
                  {editHref ? (
                    <Link
                      href={editHref}
                      className="wr-btn-ghost absolute right-0 top-0 inline-flex h-9 w-9 shrink-0 items-center justify-center px-0 py-0"
                      aria-label="Edit sighting"
                      title="Edit sighting"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                    </Link>
                  ) : null}
                  {/* Content */}
                  <div className="flex flex-col gap-2 md:gap-2.5">
                    {blackoutSpoiler ? (
                      <>
                        <div
                          role="heading"
                          aria-level={3}
                          className="wr-display min-w-0 max-w-none pr-11 text-2xl leading-snug"
                          aria-label="Sighting title hidden until spoilers are shown"
                        >
                          <SpoilerPlaceholderCopy
                            headline={headlineText}
                            descriptionMarkdown={sighting.description}
                          />
                        </div>
                        {submittedByLine}
                        <span className="sr-only">
                          Sighting title and description hidden: turn on “Show spoilers”
                          above to read them.
                        </span>
                      </>
                    ) : (
                      <>
                        <h3 className="wr-display min-w-0 max-w-none pr-11 text-2xl font-semibold leading-snug text-stone-950 dark:text-stone-50">
                          {headlineText}
                        </h3>
                        <SightingMarkdown
                          markdown={sighting.description}
                          className="w-full min-w-0 max-w-none text-stone-700 dark:text-stone-300"
                        />
                        {submittedByLine}
                      </>
                    )}
                  </div>
                  {/* Footer bar */}
                  <div className="border-t border-stone-900/10 pt-4 pb-1 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-2">
                      {episodeContext ? (
                        <span className={`inline-flex h-9 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold tracking-tight ${palette ? chipColors : "border-sky-800/25 bg-sky-50 text-sky-950 dark:border-sky-400/35 dark:bg-sky-950/45 dark:text-sky-100"}`}>
                          {episodeContext}
                        </span>
                      ) : null}
                      <p
                        className={`inline-flex h-9 shrink-0 items-center gap-x-1 rounded-lg border px-3 text-xs font-semibold tracking-tight ${palette ? chipColors : "border-orange-800/25 bg-orange-50 text-orange-950 dark:border-orange-400/35 dark:bg-orange-950/50 dark:text-amber-100"}`}
                        title={isSeries ? "Position in episode" : "Position in film"}
                        aria-label={`Sighting at ${startingTimeLabel} into the ${isSeries ? "episode" : "film"}`}
                      >
                        <span className="tabular-nums">{startingTimeLabel}</span>
                        <span className="opacity-70">
                          {isSeries ? "into episode" : "into film"}
                        </span>
                      </p>
                      {(sighting.rodentTypes ?? []).map((id) => {
                        const isOther = id === "other";
                        const opt = RODENT_TYPE_OPTIONS.find((o) => o.id === id);
                        const otherLabel = sighting.otherRodentLabel?.trim();
                        if (isOther && !otherLabel) return null;
                        const display = isOther ? otherLabel : opt?.label;
                        if (!display) return null;
                        const code = isOther ? "270F" : (opt?.openmojiCode ?? "1F400");
                        return (
                          <span
                            key={id}
                            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold tracking-tight ${palette ? chipColors : "border-stone-700/20 bg-stone-100 text-stone-900 dark:border-white/15 dark:bg-stone-800/70 dark:text-stone-100"}`}
                          >
                            <img src={`/openmoji/color/svg/${code}.svg`} alt="" width={20} height={20} aria-hidden />
                            {display}
                          </span>
                        );
                      })}
                      {(sighting.contentWarnings ?? []).map((id) => {
                        const opt = CONTENT_WARNING_OPTIONS.find((o) => o.id === id);
                        return (
                          <span
                            key={id}
                            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold tracking-tight ${palette ? chipColors : "border-yellow-800/20 bg-yellow-50 text-yellow-900 dark:border-yellow-400/25 dark:bg-yellow-950/40 dark:text-yellow-200"}`}
                          >
                            <img src={`/openmoji/color/svg/${opt ? opt.openmojiCode : "26A0"}.svg`} alt="" width={20} height={20} aria-hidden />
                            {formatContentWarningLabel(id, sighting.rodentTypes)}
                          </span>
                        );
                      })}
                      <span
                        className={`inline-flex min-h-9 max-w-full flex-wrap items-center gap-x-1.5 rounded-lg border px-2.5 text-xs font-semibold tracking-tight tabular-nums ${palette ? chipColors : "border-amber-900/25 bg-amber-50 text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/45 dark:text-amber-100"}`}
                        title="Estimated rats on screen for this moment"
                      >
                        <SightingRatPresenceVisual
                          estimatedCount={ratEstimate}
                          palette={palette}
                          className="-mx-0.5"
                        />
                        <span>{formatApproximateRatLine(ratEstimate, sighting.rodentTypes)}</span>
                      </span>
                    </div>
                  </div>
                  {curatorNote ? (
                    <div className={`mt-1 border-l-2 pl-3.5 ${palette ? "border-[color-mix(in_srgb,var(--movie-accent)_45%,rgb(214_211_209))]" : "border-amber-400/70 dark:border-amber-500/50"}`}>
                      <p className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">Curator note</p>
                      <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{curatorNote}</p>
                    </div>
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
