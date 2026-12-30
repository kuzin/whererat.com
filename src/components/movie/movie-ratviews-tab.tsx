"use client";

import { SelectMenu } from "@/components/ui/select-menu";
import { useEffect, useState, type ReactNode } from "react";
import type { TitleReview } from "@/lib/whererat";
import { tabCardClass } from "@/lib/movie-tab-classes";
import { EmptyState } from "@/components/ui/empty-state";
import { RatMark } from "@/components/ui/rat-mark";
import { SwitchFilter } from "@/components/ui/switch";

const RODENT_RE =
  /\b(rats?|ratty|rat-like|ratcatcher|mice|mouse|rodents?|gerbils?|hamsters?|squirrels?|voles?|beavers?|marmots?|guinea\s+pigs?|murine|vermin)\b/gi;

function highlightRodentWords(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  RODENT_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RODENT_RE.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <mark
        key={match.index}
        className="rounded-lg bg-amber-200/70 px-0.5 text-amber-950 not-italic dark:bg-amber-500/30 dark:text-amber-200"
      >
        {match[0]}
      </mark>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length > 0 ? parts : text;
}

type SortKey = "latest" | "lowest" | "highest";

function StarIcon({ fill }: { fill: "full" | "half" | "empty" }) {
  if (fill === "full") return <span className="text-amber-500 dark:text-amber-400" aria-hidden>★</span>;
  if (fill === "empty") return <span className="text-stone-300 dark:text-stone-600" aria-hidden>★</span>;
  return (
    <span className="relative inline-block" aria-hidden>
      <span className="text-stone-300 dark:text-stone-600">★</span>
      <span className="absolute inset-0 w-[52%] overflow-hidden text-amber-500 dark:text-amber-400">★</span>
    </span>
  );
}

function StarRating({ rating }: { rating: number }) {
  const stars = rating / 2; // 1–10 → 0.5–5
  return (
    <span className="inline-flex items-center gap-0.5 tabular-nums">
      {Array.from({ length: 5 }, (_, i) => {
        const fill = i + 1 <= stars ? "full" : i < stars ? "half" : "empty";
        return <StarIcon key={i} fill={fill} />;
      })}
      <span className="ml-1.5 text-xs font-bold text-stone-700 dark:text-stone-300">
        {rating}/10
      </span>
    </span>
  );
}

function ReviewDate({ date }: { date: string }) {
  if (!date) return null;
  let formatted: string | null = null;
  try {
    formatted = new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  } catch {
    // Ignore invalid date strings.
  }
  if (!formatted) {
    return <span className="text-xs text-stone-600 dark:text-stone-400">{date}</span>;
  }
  return (
    <time
      dateTime={date}
      className="text-xs text-stone-600 dark:text-stone-400"
    >
      {formatted}
    </time>
  );
}

type FormAction = (formData: FormData) => Promise<void>;

type Props = {
  reviews: TitleReview[];
  /** Only for signed-in moderators. */
  moderation?: { slug: string; hiddenCount: number; hide: FormAction; restore: FormAction };
};

function sortReviews(reviews: TitleReview[], sort: SortKey): TitleReview[] {
  const copy = [...reviews];
  if (sort === "latest") {
    return copy.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }
  if (sort === "highest") {
    return copy.sort((a, b) => {
      if (a.rating == null && b.rating == null) return 0;
      if (a.rating == null) return 1;
      if (b.rating == null) return -1;
      return b.rating - a.rating;
    });
  }
  // lowest
  return copy.sort((a, b) => {
    if (a.rating == null && b.rating == null) return 0;
    if (a.rating == null) return 1;
    if (b.rating == null) return -1;
    return a.rating - b.rating;
  });
}

export function MovieRatviewsTab({ reviews, moderation }: Props) {
  const [sort, setSort] = useState<SortKey>("latest");
  const [onlyRats, setOnlyRats] = useState(false);
  const [listFlash, setListFlash] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setListFlash(true);
    const t = setTimeout(() => setListFlash(false), 400);
    return () => clearTimeout(t);
  }, [onlyRats, sort]);

  const ratCount = reviews.filter((r) => r.mentionsRat).length;
  const sorted = sortReviews(reviews, sort);
  const cardClass = tabCardClass();

  // Pre-compute spacing: first visible card gets no top margin (matches space-y-4 behaviour in other tabs)
  let firstVisibleSeen = false;
  const rowMeta = sorted.map((review) => {
    const collapsed = onlyRats && !review.mentionsRat;
    const addMargin = !collapsed && firstVisibleSeen;
    // eslint-disable-next-line react-hooks/immutability
    if (!collapsed) firstVisibleSeen = true;
    return { review, collapsed, addMargin };
  });

  return (
    <div>
      <h2 className="sr-only">Reviews</h2>
      {reviews.length > 1 ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {ratCount > 0 ? (
            <SwitchFilter
              label="Mentions rodents"
              count={ratCount}
              checked={onlyRats}
              onChange={(event) => setOnlyRats(event.target.checked)}
            />
          ) : (
            <span aria-hidden className="max-sm:hidden" />
          )}
          <SelectMenu
            label="Sort reviews"
            value={sort}
            onChange={(next) => setSort(next as SortKey)}
            className="min-w-[10.5rem] grow sm:grow-0"
            options={[
              { value: "latest", label: "Latest" },
              { value: "highest", label: "Highest rated" },
              { value: "lowest", label: "Lowest rated" },
            ]}
          />
        </div>
      ) : null}


      {reviews.length === 0 ? (
        moderation?.hiddenCount ? (
          <EmptyState title="Every review is hidden">Visitors don’t see this tab.</EmptyState>
        ) : (
          <EmptyState title="No reviews yet">Refresh the details to fetch reviews from TMDB.</EmptyState>
        )
      ) : (
        <>
          <div className={`transition-opacity duration-150 ${listFlash ? "opacity-50" : "opacity-100"}`}>
            {rowMeta.map(({ review, collapsed, addMargin }) => (
              <div
                key={review.id}
                inert={collapsed}
                className={`grid transition-[grid-template-rows,opacity,margin] duration-300 motion-reduce:transition-none ${collapsed
                  ? "grid-rows-[0fr] opacity-0"
                  : `grid-rows-[1fr] opacity-100${addMargin ? " mt-4" : ""}`
                  }`}
              >
                {/* Clipped only while folded away: an open review can be any length. */}
                <div className={`min-h-0 min-w-0 ${collapsed ? "overflow-hidden" : ""}`}>
                  <ReviewCard
                    review={review}
                    className={cardClass}
                    footer={
                      moderation ? (
                        <form action={moderation.hide} className="mt-3 flex justify-end">
                          <input type="hidden" name="slug" value={moderation.slug} />
                          <input type="hidden" name="reviewId" value={review.id} />
                          <button type="submit" className="wr-btn-ghost" aria-label={`Hide the review by ${review.author}`}>
                            Hide
                          </button>
                        </form>
                      ) : null
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {moderation && moderation.hiddenCount > 0 ? (
        <form action={moderation.restore} className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="slug" value={moderation.slug} />
          <input type="hidden" name="restoreReviews" value="1" />
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {moderation.hiddenCount} {moderation.hiddenCount === 1 ? "review" : "reviews"} hidden by moderators
          </p>
          <button type="submit" className="wr-btn-ghost">
            Bring back
          </button>
        </form>
      ) : null}
    </div>
  );
}

function ReviewCard({
  review,
  className,
  footer,
}: {
  review: TitleReview;
  className: string;
  footer?: ReactNode;
}) {
  const isLong = review.text.length > 400;

  return (
    <article
      className={className}
    >
      {/* Top row: author + date, then rating on same line at sm+ */}
      <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-x-3">
        <div className="flex items-center gap-x-3">
          <span className="text-sm font-bold text-stone-800 dark:text-stone-200">
            {review.author}
          </span>
          <ReviewDate date={review.date} />
        </div>
        <div className="flex items-center gap-2">
          {review.rating != null ? <StarRating rating={review.rating} /> : null}
          {review.mentionsRat ? (
            <span
              role="img"
              aria-label="Mentions rats"
              className="cursor-default leading-none"
              title="This review mentions rats!"
            >
              <RatMark pose="sniff" size={18} />
            </span>
          ) : null}
        </div>
      </div>

      {/* Summary (title of the review) */}
      {review.summary ? (
        <p className="mb-1.5 text-base font-bold leading-snug text-stone-900 dark:text-stone-100">
          {highlightRodentWords(review.summary)}
        </p>
      ) : null}

      {/* Body — long reviews use <details> for native expand/collapse */}
      {review.text ? (
        isLong ? (
          <details className="group">
            {/* Everything inside <summary> so clicking anywhere — including
                "Show less" — toggles the <details> natively. */}
            <summary className="cursor-pointer list-none">
              {/* Closed view */}
              <div className="group-open:hidden">
                <p className="line-clamp-3 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                  {highlightRodentWords(review.text)}
                </p>
                <span className="mt-1 inline-block text-xs font-semibold text-stone-600 dark:text-stone-400">
                  Read more ↓
                </span>
              </div>
              {/* Open view */}
              <div className="hidden group-open:block">
                <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                  {highlightRodentWords(review.text)}
                </p>
                <span className="mt-1 inline-block text-xs font-semibold text-stone-600 dark:text-stone-400">
                  Show less ↑
                </span>
              </div>
            </summary>
          </details>
        ) : (
          <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
            {highlightRodentWords(review.text)}
          </p>
        )
      ) : null}
      {footer}
    </article>
  );
}
