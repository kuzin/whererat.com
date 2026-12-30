"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  MODERATOR_SESSION_COOKIE,
} from "@/lib/auth";
import { verifyModeratorSession } from "@/lib/moderator-session";
import {
  clampApproximateRatCount,
  normalizeSightingTimestampInput,
  getMoviePath,
  type Movie,
  type SightingImageSlot,
} from "@/lib/whererat";
import {
  clearMovieOverride,
  deleteMovieById,
  getMovieOverride,
  updateMovieOverride,
} from "@/lib/movie-edit-store";
import { SyncSourcesDownError, syncMovieFromImdb, type MovieSync } from "@/lib/movie-imdb-sync";
import { editApprovedSubmission, reviewSubmission } from "@/lib/moderation-store";
import { parseMovieIdentityEdits } from "@/lib/movie-identity-form";
import {
  SUBMISSION_LIMITS,
  parseReleaseYear,
  parseStrictInt,
  cleanContentWarnings,
  cleanRodentTypes,
  cleanText,
  safeReturnTo,
  sanitizeRemoteImageUrl,
} from "@/lib/submission-input";
import { deleteSightingById, updateSightingOverride } from "@/lib/sighting-edit-store";
import { getCatalogMovieByImdbId, getCatalogMovieBySlug } from "@/lib/movie-catalog";
import {
  persistSightingFiles,
  parseSightingImageGalleryForm,
  SIGHTING_GALLERY_FIELD_NAMES,
  SIGHTING_GALLERY_SENTINEL,
} from "@/lib/media-storage";

const MAX_SIGHTING_UPLOAD_BYTES = 8 * 1024 * 1024;
const HEX_COLOR_RE = /^#?[0-9a-fA-F]{6}$/;

async function requireModerator() {
  const cookieStore = await cookies();
  const session = await verifyModeratorSession(
    cookieStore.get(MODERATOR_SESSION_COOKIE)?.value,
  );
  if (!session) {
    redirect("/login");
  }
  return session;
}

async function persistSightingUploads(formData: FormData): Promise<SightingImageSlot[]> {
  const raw = formData.getAll("sightingImages");
  const files = raw.filter((e): e is File => e instanceof File && e.size > 0);
  const capped = files.slice(0, 5);
  if (!capped.length) return [];
  return persistSightingFiles(capped, MAX_SIGHTING_UPLOAD_BYTES);
}

/**
 * Which fields the next sync must leave alone: the ones just changed, plus earlier edits.
 * Clearing a field hands it back to the sync.
 */
function manualFieldsAfterEdit(
  movie: Movie,
  saved: Record<string, unknown>,
  isCleared: (name: string) => boolean,
): string[] {
  const before: Record<string, unknown> = { ...movie.metadata, ...movie };
  const earlier = new Set(movie.metadata.manualFields ?? []);
  return Object.keys(saved).filter((name) => {
    if (isCleared(name)) return false;
    return earlier.has(name) || JSON.stringify(saved[name]) !== JSON.stringify(before[name]);
  });
}

export async function updateMovieInfo(formData: FormData) {
  await requireModerator();

  const slug = String(formData.get("slug") ?? "").trim();
  const movie = await getCatalogMovieBySlug(slug);
  if (!movie) redirect("/#catalog");

  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const list = (name: string) => text(name).split(",").map((item) => item.trim()).filter(Boolean);
  const overrideAccentRaw = String(formData.get("overrideAccent") ?? "").trim();
  // Use null (not undefined) when clearing so the JSONB merge actually overwrites the stored value.
  const overrideAccent: string | null = overrideAccentRaw && HEX_COLOR_RE.test(overrideAccentRaw)
    ? (overrideAccentRaw.startsWith("#") ? overrideAccentRaw.toLowerCase() : `#${overrideAccentRaw.toLowerCase()}`)
    : null;

  const genres = list("genres");
  const countries = list("countries");
  const fields = {
    title: text("title") || movie.title,
    // Blank / junk / out-of-range input keeps the current value instead of writing 0, NaN or an int4 overflow.
    releaseYear: parseReleaseYear(formData.get("releaseYear")) ?? movie.releaseYear,
    runtimeMinutes: parseStrictInt(formData.get("runtimeMinutes"), 1, 1_000) ?? movie.runtimeMinutes,
    summary: text("summary") || movie.summary,
    posterUrl: text("posterUrl") || movie.posterUrl,
    genres: genres.length > 0 ? genres : movie.genres,
  };
  const details = {
    tagline: text("tagline"),
    rating: text("rating"),
    director: text("director"),
    writers: text("writers"),
    cast: text("cast"),
    imdbRating: text("imdbRating"),
    imdbVotes: text("imdbVotes"),
    metascore: text("metascore"),
    awards: text("awards"),
    originalLanguage: text("originalLanguage"),
    productionCountries: countries.length > 0 ? countries : movie.metadata.productionCountries,
    // An address we can't show keeps the current header. null, not undefined, so clearing it is saved.
    syncedHeaderBannerUrl: text("syncedHeaderBannerUrl")
      ? (sanitizeRemoteImageUrl(text("syncedHeaderBannerUrl")) ?? movie.metadata.syncedHeaderBannerUrl ?? null)
      : null,
  };

  await updateMovieOverride(movie.id, {
    ...fields,
    metadata: {
      ...movie.metadata,
      ...details,
      ...(formData.has("ratFacts")
        ? { ratFacts: text("ratFacts").split("\n").map((fact) => fact.trim()).filter(Boolean) }
        : {}),
      manualFields: manualFieldsAfterEdit(movie, { ...fields, ...details }, (name) =>
        text(name === "productionCountries" ? "countries" : name) === "",
      ),
      overrideAccent,
      // null (not undefined) so the JSONB merge overwrites the stored value; undefined is dropped.
      pagePalette: null,
      pagePaletteDark: null,
    },
  });

  revalidatePath(`/movies/${slug}`);
  revalidatePath(`/shows/${slug}`);
  revalidatePath("/moderation");
  redirect(`${getMoviePath(movie)}?toast=movie-saved`);
}

/** Takes one review off the page, and keeps it off when the title is refreshed. */
export async function hideReview(formData: FormData) {
  await requireModerator();
  const slug = String(formData.get("slug") ?? "").trim();
  const reviewId = String(formData.get("reviewId") ?? "").trim();
  const movie = await getCatalogMovieBySlug(slug);
  if (!movie) redirect("/#catalog");

  const reviews = movie.metadata.imdbReviews ?? [];
  if (reviews.some((review) => review.id === reviewId)) {
    await updateMovieOverride(movie.id, {
      ...(await getMovieOverride(movie.id)),
      metadata: {
        ...movie.metadata,
        imdbReviews: reviews.filter((review) => review.id !== reviewId),
        hiddenReviewIds: [...(movie.metadata.hiddenReviewIds ?? []), reviewId],
      },
    });
  }
  revalidatePath(`/movies/${slug}`);
  revalidatePath(`/shows/${slug}`);
  redirect(`${getMoviePath(movie)}?tab=rat-views&toast=review-hidden`);
}

export async function resyncMovieFromImdb(formData: FormData) {
  await requireModerator();
  const slug = String(formData.get("slug") ?? "").trim();
  const movie = await getCatalogMovieBySlug(slug);
  if (!movie) redirect("/#catalog");

  const refreshPages = () => {
    revalidatePath(`/movies/${slug}`);
    revalidatePath(`/shows/${slug}`);
    revalidatePath("/moderation");
  };

  if (!process.env.OMDB_API_KEY || !movie.externalIds.imdb) {
    await clearMovieOverride(movie.id);
    refreshPages();
    redirect(`${getMoviePath(movie)}?toast=resync-no-key`);
  }

  // Hidden reviews were taken out of the saved list, so bringing them back means fetching them again.
  const restoreReviews = formData.get("restoreReviews") === "1";
  let sync: MovieSync | undefined;
  try {
    sync = await syncMovieFromImdb(
      restoreReviews ? { ...movie, metadata: { ...movie.metadata, hiddenReviewIds: [] } } : movie,
    );
  } catch (error) {
    if (!(error instanceof SyncSourcesDownError)) throw error;
  }
  if (!sync) redirect(`${getMoviePath(movie)}?toast=resync-failed`);

  refreshPages();
  const params = new URLSearchParams({ toast: "resync-complete", meta: "1", tmdbbanner: sync.tmdb });
  if (restoreReviews) params.set("tab", "rat-views");
  // The type may have changed, and with it the address.
  redirect(`/${sync.isSeries ? "shows" : "movies"}/${slug}?${params}`);
}

export async function deleteMovie(formData: FormData) {
  const session = await requireModerator();
  if (session.role !== "owner") {
    redirect("/login");
  }
  const slug = String(formData.get("slug") ?? "").trim();
  const movie = await getCatalogMovieBySlug(slug);
  if (!movie) redirect("/#catalog");
  await deleteMovieById(movie.id);
  revalidatePath("/");
  revalidatePath(`/movies/${slug}`);
  revalidatePath(`/shows/${slug}`);
  revalidatePath("/moderation");
  redirect("/?toast=deleted");
}

export async function updateSightingInfo(formData: FormData) {
  const moderator = await requireModerator();
  const slug = String(formData.get("slug") ?? "").trim();
  const returnTo = safeReturnTo(formData.get("returnTo"), `/movies/${slug}`);
  const sightingId = String(formData.get("sightingId") ?? "").trim();
  const title = cleanText(formData.get("title"), SUBMISSION_LIMITS.sightingTitle);
  const timestamp = normalizeSightingTimestampInput(
    cleanText(formData.get("timestamp"), SUBMISSION_LIMITS.timestamp),
  );
  const description = cleanText(formData.get("description"), SUBMISSION_LIMITS.description);
  const spoiler = formData.get("spoiler") === "on";
  const approximateRatCount = clampApproximateRatCount(
    formData.get("approximateRatCount"),
  );
  const curatorNote = cleanText(formData.get("curatorNote"), 2_000);
  const otherWarning = cleanText(formData.get("contentWarningOther"), SUBMISSION_LIMITS.contentWarning);
  const contentWarnings = cleanContentWarnings([
    ...formData.getAll("contentWarnings"),
    ...(otherWarning ? [otherWarning] : []),
  ]);
  const rodentTypes = cleanRodentTypes(formData.getAll("rodentTypes"));
  const otherRodentLabel = cleanText(formData.get("otherRodentLabel"), 60);
  const reason = "Edited from movie page.";
  const galleryManaged = Boolean(formData.get(SIGHTING_GALLERY_SENTINEL));
  const legacyListManaged = String(formData.get("imageListManaged") ?? "") === "1";
  let nextImages: SightingImageSlot[] = [];
  if (galleryManaged) {
    nextImages = await parseSightingImageGalleryForm(
      formData,
      SIGHTING_GALLERY_FIELD_NAMES,
    );
  } else if (legacyListManaged) {
    const finalImageAlts = formData
      .getAll("finalImageAlt")
      .map((value) => String(value ?? "").trim());
    nextImages = formData
      .getAll("finalImageUrl")
      .map((value) => String(value ?? "").trim())
      .filter(Boolean)
      .map((url, index) => ({
        url,
        alt: finalImageAlts[index] || undefined,
      }))
      .slice(0, 5);
  } else {
    const existingImageUrls = formData
      .getAll("existingImageUrl")
      .map((value) => String(value ?? "").trim())
      .filter(Boolean);
    const existingImageAlts = formData
      .getAll("existingImageAlt")
      .map((value) => String(value ?? "").trim());
    const removeExistingImageUrls = new Set(
      formData
        .getAll("removeExistingImageUrl")
        .map((value) => String(value ?? "").trim())
        .filter(Boolean),
    );
    const keptExistingImages: SightingImageSlot[] = existingImageUrls
      .map((url, index) => ({
        url,
        alt: existingImageAlts[index] || undefined,
      }))
      .filter((slot) => !removeExistingImageUrls.has(slot.url));
    const uploadedImages = await persistSightingUploads(formData);
    nextImages = [...keptExistingImages, ...uploadedImages].slice(0, 5);
  }
  const leadImage = nextImages[0];

  if (!slug || !sightingId || !title || !timestamp || !description) {
    redirect(returnTo);
  }

  let movedToPath: string | undefined;
  if (sightingId.startsWith("queue-")) {
    const submissionId = sightingId.slice("queue-".length);
    const movieIdentity = parseMovieIdentityEdits(formData);
    if (!movieIdentity.ok) {
      const sep = returnTo.includes("?") ? "&" : "?";
      redirect(`${returnTo}${sep}toast=invalid-movie`);
    }
    // An edit to a live sighting, not a fresh approval: no e-mail to the submitter, and the
    // original approval keeps its time and reviewer. It also refuses (under a row lock) if
    // the sighting was denied or requeued since the form was opened.
    const saved = await editApprovedSubmission({
      submissionId,
      moderator,
      reason,
      edits: {
        ...movieIdentity.edits,
        title,
        timestamp,
        description,
        spoiler,
        approximateRatCount,
        curatorNote: curatorNote || undefined,
        images: nextImages,
        imageUrl: leadImage?.url,
        imageAlt: leadImage?.alt,
        contentWarnings: contentWarnings.length ? contentWarnings : undefined,
        rodentTypes: rodentTypes.length ? rodentTypes : undefined,
        otherRodentLabel:
          rodentTypes.includes("other") && otherRodentLabel ? otherRodentLabel : undefined,
      },
    });
    if (!saved) {
      // Denied or sent back to the queue since the form was opened; nothing was written.
      revalidatePath(returnTo.split("?")[0] || `/movies/${slug}`);
      const sep = returnTo.includes("?") ? "&" : "?";
      redirect(`${returnTo}${sep}toast=sighting-not-live`);
    }
    // Re-homed under a different title: the sighting is no longer on this page.
    const newImdbId = movieIdentity.edits.imdbId;
    if (newImdbId && newImdbId !== (await getCatalogMovieBySlug(slug))?.externalIds.imdb) {
      const target = await getCatalogMovieByImdbId(newImdbId);
      if (target) movedToPath = getMoviePath(target);
    }
  } else {
    await updateSightingOverride(sightingId, {
      title,
      timestamp,
      description,
      spoiler,
      approximateRatCount,
      curatorNote: curatorNote || undefined,
      images: nextImages,
      imageUrl: leadImage?.url,
      imageAlt: leadImage?.alt,
      contentWarnings: contentWarnings.length ? contentWarnings : undefined,
      rodentTypes: rodentTypes.length ? rodentTypes : undefined,
      otherRodentLabel:
        rodentTypes.includes("other") && otherRodentLabel ? otherRodentLabel : undefined,
    });
  }

  revalidatePath(returnTo.split("?")[0] || `/movies/${slug}`);
  revalidatePath("/moderation");
  if (movedToPath) {
    revalidatePath(movedToPath);
    redirect(`${movedToPath}?toast=sighting-saved`);
  }
  const sightingSavedReturnTo = returnTo.includes("?")
    ? `${returnTo}&toast=sighting-saved`
    : `${returnTo}?toast=sighting-saved`;
  redirect(sightingSavedReturnTo);
}

export async function deleteSighting(formData: FormData) {
  await requireModerator();
  const slug = String(formData.get("slug") ?? "").trim();
  const returnTo = safeReturnTo(formData.get("returnTo"), `/movies/${slug}`);
  const sightingId = String(formData.get("sightingId") ?? "").trim();
  if (!slug || !sightingId) {
    redirect(returnTo);
  }
  let toast = "deleted";
  if (sightingId.startsWith("queue-")) {
    const submissionId = sightingId.slice("queue-".length);
    const moderator = await requireModerator();
    const result = await reviewSubmission({
      submissionId,
      decision: "rejected",
      moderator,
      reason: "Removed from movie page.",
      expectedStatus: "approved",
    });
    if (!result.applied) toast = "moderation-stale";
  } else {
    await deleteSightingById(sightingId);
  }
  revalidatePath(returnTo.split("?")[0] || `/movies/${slug}`);
  revalidatePath("/moderation");
  const returnToWithToast = returnTo.includes("?")
    ? `${returnTo}&toast=${toast}`
    : `${returnTo}?toast=${toast}`;
  redirect(returnToWithToast);
}
