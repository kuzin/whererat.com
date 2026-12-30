import Link from "next/link";
import type { ReactNode } from "react";

type PagingBarProps = {
  page: number;
  pageSize: number;
  total: number;
  /** Names the bar for screen readers, e.g. "Sightings pages". */
  label: string;
  /** Set to false when the list sits partway down the page, so paging doesn't jump to the top. */
  scroll?: boolean;
} & (
  | { hrefFor: (page: number) => string; onPage?: never }
  | { /** For lists that page in the browser, without a URL. */ onPage: (page: number) => void; hrefFor?: never }
);

/** Previous, "Showing 1–24 of 27", Next. Renders nothing when everything fits on one page. */
export function PagingBar({ page, pageSize, total, label, scroll, hrefFor, onPage }: PagingBarProps) {
  if (total <= pageSize) return null;

  const start = (page - 1) * pageSize;
  const step = (target: number, name: string, children: ReactNode) => {
    const props = { "aria-label": name, className: "wr-btn-ghost shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40", children };
    const enabled = target >= 1 && (target - 1) * pageSize < total;
    // Real links, so crawlers and visitors without JavaScript can reach every page.
    return enabled && hrefFor ? (
      <Link href={hrefFor(target)} scroll={scroll} prefetch={false} {...props} />
    ) : (
      <button type="button" disabled={!enabled} onClick={onPage && (() => onPage(target))} {...props} />
    );
  };

  return (
    <nav aria-label={label} className="mt-6 flex items-center justify-between gap-3">
      {step(page - 1, "Previous page", "← Previous")}
      <p className="text-center text-sm font-semibold tabular-nums text-stone-600 dark:text-stone-300">
        Showing {start + 1}–{Math.min(start + pageSize, total)} of {total}
      </p>
      {step(page + 1, "Next page", "Next →")}
    </nav>
  );
}
