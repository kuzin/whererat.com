/**
 * Shared card-style helpers so every tab panel looks the same.
 *
 * Standard card  — neutral info block (text content)
 * Media card     — poster / video thumbnail (overflow-hidden, no padding)
 */

// ── Border + background colour tokens (no structural classes) ────────────────

const cardColors = "border-[var(--wr-card-border)] bg-[var(--wr-surface-cream-soft)] dark:bg-[#332d29]";

export function tabCardColors(): string {
  return cardColors;
}

// ── Composite helpers ────────────────────────────────────────────────────────

/** Text content card: same colours + standard padding. */
export function tabCardClass(): string {
  return `rounded-2xl border px-5 py-4 shadow-card ${cardColors}`;
}

/** Media card: same colours, overflow-hidden, no outer padding (image fills it). */
export function tabMediaCardClass(): string {
  return `rounded-2xl border overflow-hidden shadow-card ${cardColors}`;
}
