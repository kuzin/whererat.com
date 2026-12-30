import type { ReactNode } from "react";

const TONES = {
  neutral:
    "border-[var(--wr-card-border)] bg-[var(--wr-inset-bg)] text-stone-700 dark:text-stone-300",
  amber:
    "border-amber-700/35 bg-amber-100 text-amber-950 dark:border-amber-400/25 dark:bg-amber-950/35 dark:text-amber-200",
  red: "border-red-700/35 bg-red-100 text-red-950 dark:border-red-400/30 dark:bg-red-950/35 dark:text-red-200",
  green:
    "border-emerald-700/35 bg-emerald-100 text-emerald-950 dark:border-emerald-400/25 dark:bg-emerald-950/35 dark:text-emerald-200",
};

/** A short label for a state or fact. Amber needs attention, red is a warning, green is approved. */
export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
