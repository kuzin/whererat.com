import { cache } from "react";
import { getCatalogMovieBySlug } from "@/lib/movie-catalog";
import { applyMovieOverride, getMovieOverride } from "@/lib/movie-edit-store";
import { getMergedSightingsForMovie } from "@/lib/moderation-store";
import { rodentSwarmNoun, rodentSwarmNounPlural, type Movie } from "@/lib/whererat";

export type TitleShare = {
  movie: Movie;
  sightingCount: number;
  /** "3 rat sightings", "1 mouse sighting" or "No sightings yet". */
  countLabel: string;
  /** Page and social title, without the site name. */
  title: string;
  description: string;
};

/** Spoiler-free wording for a title's search result and share card. */
export function describeTitle(
  movie: Movie,
  sightings: readonly { rodentTypes?: string[] }[],
): TitleShare {
  const types = [...new Set(sightings.flatMap((s) => (s.rodentTypes?.length ? s.rodentTypes : ["rat"])))];
  const noun = rodentSwarmNoun(types).toLowerCase();
  const nounPlural = rodentSwarmNounPlural(types).toLowerCase();
  const count = sightings.length;
  const countLabel = count === 0 ? "No sightings yet" : `${count} ${noun} sighting${count === 1 ? "" : "s"}`;

  return {
    movie,
    sightingCount: count,
    countLabel,
    title: `${movie.title} (${movie.releaseYear}) — ${rodentSwarmNoun(types)} Sightings`,
    description:
      count === 0
        ? `Are there any rats in ${movie.title}? Nobody has logged one yet. Spotted one? Add it to WhereRat.`
        : `See where ${nounPlural} appear in ${movie.title}. ${countLabel} catalogued on WhereRat, with spoilers hidden.`,
  };
}

/** Undefined when the slug is unknown or the title was deleted. */
export const getTitleShare = cache(async (slug: string): Promise<TitleShare | undefined> => {
  const baseMovie = await getCatalogMovieBySlug(slug);
  if (!baseMovie) return undefined;
  const [override, sightings] = await Promise.all([
    getMovieOverride(baseMovie.id),
    getMergedSightingsForMovie(baseMovie.id),
  ]);
  return describeTitle(applyMovieOverride(baseMovie, override), sightings);
});
