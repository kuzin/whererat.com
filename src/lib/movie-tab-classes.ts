/**
 * Shared card-style helpers so every tab panel looks identical per-movie.
 *
 * Standard card  — neutral info block (text content)
 * Highlight card — rat-mention or featured content
 * Media card     — poster / video thumbnail (overflow-hidden, no padding)
 */

// ── Border + background colour tokens (no structural classes) ────────────────

export function tabCardColors(palette: boolean): string {
  return palette
    ? [
      "border-[var(--wr-card-border)]",
      "bg-[color-mix(in_srgb,var(--movie-column-wash)_48%,rgb(253_251_246))]",
      "dark:bg-[color-mix(in_srgb,var(--movie-accent)_18%,rgb(28_20_14))]",
    ].join(" ")
    : "border-[var(--wr-card-border)] bg-[var(--wr-surface-cream-soft)]";
}

// ── Composite helpers ────────────────────────────────────────────────────────

/** Text content card: same colours + standard padding. */
export function tabCardClass(palette: boolean): string {
  return `rounded-2xl border px-5 py-4 shadow-card ${tabCardColors(palette)}`;
}

/** Highlighted card (rat-mentions, featured items). */
export function tabHighlightCardClass(palette: boolean): string {
  return palette
    ? [
      "rounded-xl border px-5 py-4",
      "border-[color-mix(in_srgb,var(--movie-accent)_55%,rgb(180_100_40))]",
      "bg-[color-mix(in_srgb,var(--movie-column-wash)_50%,rgb(255_248_230))]",
      "dark:border-[color-mix(in_srgb,var(--movie-accent)_45%,rgb(120_80_20/0.7))]",
      "dark:bg-[color-mix(in_srgb,var(--movie-accent)_24%,rgb(30_18_8))]",
    ].join(" ")
    : "rounded-xl border px-5 py-4 border-amber-400/70 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-950/30";
}

/** Media card: same colours, overflow-hidden, no outer padding (image fills it). */
export function tabMediaCardClass(palette: boolean): string {
  return `rounded-2xl border overflow-hidden shadow-card ${tabCardColors(palette)}`;
}

/** Shared section header border for all tab panels. */
export function tabHeaderBorderClass(palette: boolean): string {
  return palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)]"
    : "border-[var(--wr-divider)]";
}
