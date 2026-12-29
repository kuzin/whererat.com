import type { ReactNode } from "react";
import { RatMark, type RatPose } from "@/components/ui/rat-mark";

/** "Nothing here" box: one look for every empty list on the site. */
export function EmptyState({
  title,
  children,
  action,
  className = "",
  pose = "creep",
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** Extra colors, e.g. a movie page's tint. */
  className?: string;
  pose?: RatPose;
}) {
  return (
    <div
      className={`rounded-2xl bg-[var(--wr-inset-bg)] px-6 py-14 text-center ${className}`}
    >
      <RatMark pose={pose} size={44} className="mx-auto" />
      <h3 className="wr-title-card mt-4 text-stone-950 dark:text-stone-50">{title}</h3>
      {children ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          {children}
        </p>
      ) : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
