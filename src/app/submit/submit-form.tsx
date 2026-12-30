"use client";

import { useState, useTransition, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { normalizeImdbId, OTHER_RODENT_ID, RODENT_TYPE_OPTIONS, rodentCountFieldLabel, rodentSwarmNoun } from "@/lib/whererat";
import {
  SightingTimestampField,
  SightingRatCountField,
  SightingDescriptionField,
  SightingContentWarningsField,
  SightingRodentTypesField,
} from "@/components/forms/sighting-fields";
import { MovieSearchField } from "@/components/forms/movie-search-field";
import { ImageUploadGallery } from "@/components/forms/image-upload-gallery";
import { ErrorNotice, FieldError } from "@/components/ui/notice";
import { buildReceipt, saveReceipt } from "./submission-receipt";
import { SwitchRow } from "@/components/ui/switch";
import { SUBMISSION_LIMITS } from "@/lib/submission-input";
import type { PublicSightingSubmitFailureCode } from "@/lib/public-sighting-submit";

// Main SubmitForm component (restored full implementation)
type PreselectedMovie = {
  title: string;
  year: string;
  yearRange?: string;
  imdbId: string;
  kind: "movie" | "series";
  posterUrl: string;
  runtime?: string;
  rating?: string;
  imdbRating?: string;
  totalSeasons?: number;
  totalEpisodes?: number;
};

/** Fields that can be wrong, in the order they appear on the page. */
const FIELD_ORDER = [
  "movieSelection",
  "seasonNumber",
  "episodeNumber",
  "sightingTitle",
  "otherRodentLabel",
  "timestamp",
  "description",
  "submitterName",
  "submitterEmail",
];

/** Why sending failed. The form keeps everything, so each one says what to do next. */
const FAILURES: Record<PublicSightingSubmitFailureCode, { title: string; body: string }> = {
  "rate-limited": {
    title: "That’s a lot of rats at once",
    body: "You can send five sightings an hour. Keep this page open and try again later.",
  },
  "no-imdb": {
    title: "Pick the movie or show from the search",
    body: "Choosing it from the results tells us exactly which one you mean.",
  },
  missing: { title: "Something’s missing", body: "Check the required fields, then submit again." },
  "server-error": {
    title: "We couldn’t send your sighting",
    body: "Check your connection and try again. Everything you filled in is still here.",
  },
};

type SubmitFormProps = {
  canAutoApprove: boolean;
  moderatorName?: string;
  loggedInName?: string;
  loggedInEmail?: string;
  submitAction: (formData: FormData) => Promise<{ failure: PublicSightingSubmitFailureCode }>;
  initialMovie?: PreselectedMovie;
};

export function SubmitForm({
  canAutoApprove,
  moderatorName,
  loggedInName,
  loggedInEmail,
  submitAction,
  initialMovie,
}: SubmitFormProps) {
  const lockedSubmitterFields = Boolean(loggedInName && loggedInEmail);
  const [selectedImdbKind, setSelectedImdbKind] = useState<"movie" | "series" | undefined>(
    initialMovie?.kind,
  );
  const [selectedMovie, setSelectedMovie] = useState<{ runtime?: string } | undefined>(initialMovie);
  const [selectedRodentTypes, setSelectedRodentTypes] = useState<string[]>(["rat"]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<PublicSightingSubmitFailureCode>();
  const [imagesBusy, setImagesBusy] = useState(false);
  const [isSending, startSending] = useTransition();

  const runtimeMinutes = Number.parseInt(selectedMovie?.runtime ?? "", 10) || undefined;
  const submitButton = (
    <SubmitButton
      label={failure ? "Try again" : "Submit for review"}
      busyLabel={isSending ? "Submitting…" : imagesBusy ? "Getting images ready…" : undefined}
    />
  );

  const inputErrorClass =
    "border-red-700/70 focus-visible:border-red-700 dark:border-red-400/65 dark:focus-visible:border-red-400";

  const errorFor = (name: string) => fieldErrors[name];

  const clearError = (name: string) =>
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });

  const orderedErrors = FIELD_ORDER.filter((f) => fieldErrors[f]).map((f) => ({
    field: f,
    message: fieldErrors[f]!,
  }));

  // `onSubmit` calls this itself, because React empties a form after its `action` runs, even
  // when sending failed. The `action` is only for a submit made before the page is interactive.
  const send = (data: FormData) =>
    startSending(async () => {
      saveReceipt(buildReceipt(data, runtimeMinutes));
      try {
        const result = await submitAction(data);
        setFailure(result.failure);
      } catch (error) {
        unstable_rethrow(error); // the redirect to the confirmation
        setFailure("server-error");
      }
    });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending || imagesBusy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const nextFieldErrors: Record<string, string> = {};

    const movieTitle = String(data.get("movieTitle") ?? "").trim();
    const timestamp = String(data.get("timestamp") ?? "").trim();
    const sightingTitle = String(data.get("sightingTitle") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const imdbFromForm = normalizeImdbId(String(data.get("imdbId") ?? ""));
    const submitterName = String(data.get("submitterName") ?? "").trim();
    const submitterEmail = String(data.get("submitterEmail") ?? "").trim();
    const imdbKind = String(data.get("imdbKind") ?? "").trim();
    const seasonNumber = String(data.get("seasonNumber") ?? "").trim();
    const episodeNumber = String(data.get("episodeNumber") ?? "").trim();

    const setErr = (name: string, message: string) => {
      if (!nextFieldErrors[name]) nextFieldErrors[name] = message;
    };

    if (!movieTitle) {
      setErr("movieSelection", "Search for the movie or show, then pick it from the list.");
    } else if (!imdbFromForm) {
      setErr("movieSelection", "Pick the movie or show from the search results.");
    }
    if (!sightingTitle) setErr("sightingTitle", "Give this moment a name.");
    if (data.get("rodentTypes") === OTHER_RODENT_ID && !String(data.get("otherRodentLabel") ?? "").trim()) {
      setErr("otherRodentLabel", "Tell us which rodent it is.");
    }
    if (!timestamp) {
      setErr("timestamp", "Set roughly when it happens.");
    } else {
      const percent = Number.parseInt(timestamp.replace("%", ""), 10);
      if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
        setErr("timestamp", "Use a percentage from 0 to 100.");
      }
    }
    if (!description) setErr("description", "Describe what you saw.");
    if (!submitterName) setErr("submitterName", "Add your name so we can credit you.");
    if (imdbKind === "series") {
      const season = Number.parseInt(seasonNumber, 10);
      const episode = Number.parseInt(episodeNumber, 10);
      if (!Number.isFinite(season) || season < 1)
        setErr("seasonNumber", "Choose the season.");
      if (!Number.isFinite(episode) || episode < 1)
        setErr("episodeNumber", "Choose the episode.");
    }
    if (submitterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitterEmail)) {
      setErr("submitterEmail", "That email address doesn’t look right. Fix it or leave it blank.");
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFailure(undefined);
      setFieldErrors(nextFieldErrors);
      const first = FIELD_ORDER.find((f) => nextFieldErrors[f]);
      if (first) requestAnimationFrame(() => focusField(first!));
      return;
    }

    setFieldErrors({});
    send(data);
  };

  // An error goes away as soon as its field is edited; submitting checks again.
  const onInput = (event: FormEvent<HTMLFormElement>) => {
    const field = event.target as HTMLInputElement;
    clearError(field.dataset.field ?? field.name);
  };

  return (
    <form action={send} noValidate onSubmit={onSubmit} onInput={onInput} className="grid gap-8">
      {/* Hidden fields for logged-in moderators so the submission logic gets their identity */}
      {(canAutoApprove || moderatorName) && loggedInName && (
        <>
          <input type="hidden" name="submitterName" value={loggedInName} />
          {loggedInEmail && <input type="hidden" name="submitterEmail" value={loggedInEmail} />}
        </>
      )}

      {/* Error summary — click each item to jump to the field */}
      {orderedErrors.length > 0 ? (
        <ErrorNotice
          title={orderedErrors.length === 1 ? "One thing to fix" : `${orderedErrors.length} things to fix`}
        >
          <ul className="space-y-1">
            {orderedErrors.map(({ field, message }) => (
              <li key={field}>
                <button
                  type="button"
                  onClick={() => focusField(field)}
                  className="cursor-pointer rounded text-left underline underline-offset-2 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-red-700 dark:focus-visible:ring-red-300"
                >
                  {message}
                </button>
              </li>
            ))}
          </ul>
        </ErrorNotice>
      ) : null}

      {/* -- 01 · Find the film ----------------------------------------------- */}
      <div className="grid gap-6">
        <SectionHeader
          title={selectedMovie ? `The ${selectedImdbKind === "series" ? "show" : "movie"}` : "Find the movie or show"}
        />
        <MovieSearchField
          fieldErrors={fieldErrors}
          onKindChange={setSelectedImdbKind}
          onMovieSelect={setSelectedMovie}
          onFieldEdited={clearError}
          initialMovie={
            initialMovie
              ? { ...initialMovie, genre: undefined, plot: undefined, source: "Seed" }
              : undefined
          }
        />
      </div>

      {/* -- 02 · The rat moment ---------------------------------------------- */}
      <div className="grid gap-6 border-t border-[var(--wr-divider)] pt-8">
        <SectionHeader title="The sighting" />
        {/* Sighting title */}
        <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
          <span>
            Name this moment
            <RequiredMarker />
          </span>
          <input
            data-field="sightingTitle"
            name="sightingTitle"
            required
            maxLength={SUBMISSION_LIMITS.sightingTitle}
            placeholder="e.g., Rat darts across the kitchen counter mid-chase"
            aria-invalid={Boolean(errorFor("sightingTitle"))}
            aria-describedby={errorFor("sightingTitle") ? "error-sightingTitle" : undefined}
            className={`wr-input ${errorFor("sightingTitle") ? inputErrorClass : ""}`}
          />
          <FieldError id="error-sightingTitle">{errorFor("sightingTitle")}</FieldError>
        </label>

        {/* Rodent type */}
        <SightingRodentTypesField
          onTypesChange={(types) => {
            setSelectedRodentTypes(types);
            clearError("otherRodentLabel");
          }}
          errorMessage={errorFor("otherRodentLabel")}
        />

        {/* Timestamp */}
        <SightingTimestampField
          required
          label={`When in the ${selectedImdbKind === "series" ? "episode" : "movie"}?`}
          errorMessage={errorFor("timestamp")}
          runtimeMinutes={runtimeMinutes}
        />

        {/* Rat count */}
        <SightingRatCountField
          label={rodentCountFieldLabel(selectedRodentTypes)}
          openmojiCode={RODENT_TYPE_OPTIONS.find((o) => o.id === selectedRodentTypes[0])?.openmojiCode ?? "1F400"}
          rodentId={selectedRodentTypes[0]}
          noun={rodentSwarmNoun(selectedRodentTypes)}
        />

        {/* Description */}
        <SightingDescriptionField
          required
          simple
          minRows={4}
          maxLength={SUBMISSION_LIMITS.description}
          errorMessage={errorFor("description")}
        />

        {/* Images — part of the sighting, not "about you" */}
        <ImageUploadGallery
          label="Sighting images"
          hintSuffix="(optional)"
          onBusyChange={setImagesBusy}
          aspectRatio="wide"
          maxImages={5}
          fileFieldName="sightingImageFile"
          urlFieldName="sightingImageUrl"
          altFieldName="sightingImageAlt"
          positionXFieldName="sightingImagePositionX"
          positionYFieldName="sightingImagePositionY"
          zoomFieldName="sightingImageZoom"
          sentinelFieldName="sightingImageListManaged"
        />
      </div>

      {/* -- 03 · Spoilers and warnings --------------------------------------- */}
      <div className="grid gap-6 border-t border-[var(--wr-divider)] pt-8">
        <SectionHeader title="Spoilers and warnings" />
        <div className="overflow-hidden rounded-xl wr-inset">
          <SwitchRow name="spoiler" label="Contains plot spoilers" />

          <SightingContentWarningsField embedded rodentTypes={selectedRodentTypes} />
        </div>
      </div>

      {/* -- 04 · Credit yourself --------------------------------------------- */}
      {!(canAutoApprove || moderatorName) && (
        <div className="grid gap-6 border-t border-[var(--wr-divider)] pt-8">
          <SectionHeader title="Credit yourself" />
          <div className="grid gap-6">
            <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
              <span>
                Your name
                <RequiredMarker />
              </span>
              {lockedSubmitterFields ? (
                <input name="submitterName" type="hidden" value={loggedInName} />
              ) : null}
              <input
                data-field="submitterName"
                name={lockedSubmitterFields ? "submitterNameDisplay" : "submitterName"}
                required
                maxLength={SUBMISSION_LIMITS.submitterName}
                autoComplete="name"
                placeholder="e.g. Jane Smith"
                defaultValue={lockedSubmitterFields ? loggedInName : undefined}
                disabled={lockedSubmitterFields}
                readOnly={lockedSubmitterFields}
                aria-invalid={Boolean(errorFor("submitterName"))}
                aria-describedby={errorFor("submitterName") ? "error-submitterName" : undefined}
                className={`wr-input ${lockedSubmitterFields ? "opacity-80" : ""} ${errorFor("submitterName") ? inputErrorClass : ""}`}
              />
              <FieldError id="error-submitterName">{errorFor("submitterName")}</FieldError>
            </label>
            <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
              <span className="flex items-baseline">
                Email
                <span className="ml-1 text-xs font-medium text-stone-600 dark:text-stone-400">(optional)</span>
              </span>
              {lockedSubmitterFields ? (
                <input name="submitterEmail" type="hidden" value={loggedInEmail} />
              ) : null}
              <input
                data-field="submitterEmail"
                name={lockedSubmitterFields ? "submitterEmailDisplay" : "submitterEmail"}
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.com"
                defaultValue={lockedSubmitterFields ? loggedInEmail : undefined}
                disabled={lockedSubmitterFields}
                readOnly={lockedSubmitterFields}
                aria-invalid={Boolean(errorFor("submitterEmail"))}
                aria-describedby={`hint-submitterEmail${errorFor("submitterEmail") ? " error-submitterEmail" : ""}`}
                className={`wr-input ${lockedSubmitterFields ? "opacity-80" : ""} ${errorFor("submitterEmail") ? inputErrorClass : ""}`}
              />
              <span id="hint-submitterEmail" className="text-xs font-medium text-stone-600 dark:text-stone-400">
                We’ll let you know when your sighting is reviewed.
              </span>
              <FieldError id="error-submitterEmail">{errorFor("submitterEmail")}</FieldError>
            </label>
          </div>
        </div>
      )}

      {canAutoApprove ? (
        <div className="overflow-hidden rounded-xl wr-inset">
          <SwitchRow
            name="autoApprove"
            label="Auto-approve this submission"
            hint={<>Signed in as {moderatorName} · skips the pending queue</>}
          />
        </div>
      ) : null}

      {/* A failure takes over the button's row: the reason and the way out, together. */}
      {failure ? (
        <ErrorNotice title={FAILURES[failure].title} action={submitButton} actionBeside>
          {FAILURES[failure].body}
        </ErrorNotice>
      ) : (
        <div>{submitButton}</div>
      )}
    </form>
  );
}

// -- Small shared pieces ------------------------------------------------------

function RequiredMarker() {
  return (
    <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">
      *
    </span>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="wr-title-section text-stone-950 dark:text-stone-50">
      {title}
    </h2>
  );
}

function SubmitButton({ label, busyLabel }: { label: string; busyLabel?: string }) {
  return (
    <button type="submit" disabled={Boolean(busyLabel)} className="wr-btn-primary w-full sm:w-auto">
      {busyLabel ? (
        <span className="flex items-center gap-2">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {busyLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

function focusField(name: string) {
  const el =
    document.querySelector<HTMLElement>(`[data-field="${name}"]`) ??
    document.querySelector<HTMLElement>(`[name="${name}"]`);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus();
  }
}
