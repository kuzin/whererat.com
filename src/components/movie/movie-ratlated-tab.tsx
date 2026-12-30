import type { RelatedTitle } from "@/lib/whererat";
import { resizeTmdbImage } from "@/lib/tmdb-image";
import { tabMediaCardClass } from "@/lib/movie-tab-classes";
import { EmptyState } from "@/components/ui/empty-state";
import { RatMark } from "@/components/ui/rat-mark";

function formatRating(rating: number) {
  return rating.toFixed(1);
}

function RelatedCard({
  title,
}: {
  title: RelatedTitle;
}) {
  const cardBase = `${tabMediaCardClass()}`;

  return (
    <a
      href={title.url}
      target="_blank"
      rel="noreferrer"
      className={`group flex flex-col no-underline ${cardBase}`}
      aria-label={`${title.title}${title.year ? ` (${title.year})` : ""} on TMDB`}
    >
      {/* Poster */}
      <div className="aspect-[2/3] w-full overflow-hidden bg-stone-200 dark:bg-stone-800">
        {title.posterUrl ? (

          <img
            src={resizeTmdbImage(title.posterUrl, "w342")}
            alt={`${title.title} poster`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <RatMark pose="creep" size={36} className="opacity-60" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p title={title.title} className="truncate text-sm font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:underline">
          {title.title}
        </p>
        <div className="mt-auto flex items-center justify-between gap-1 pt-0.5">
          {title.year ? (
            <span className="text-xs text-stone-600 dark:text-stone-400">
              {title.year}
            </span>
          ) : (
            <span />
          )}
          {title.rating != null ? (
            <span className="flex items-center gap-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <span aria-hidden>★</span>
              {formatRating(title.rating)}
            </span>
          ) : null}
        </div>
      </div>
    </a>
  );
}

type Props = {
  titles: RelatedTitle[];
};

export function MovieRatlatedTab({ titles }: Props) {
  return (
    <div>
      <h2 className="sr-only">Related</h2>

      {titles.length === 0 ? (
        <EmptyState title="No related titles yet">Refresh the details to fetch recommendations from TMDB.</EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
          {titles.map((title) => (
            <li key={title.id}>
              <RelatedCard title={title} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
