/**
 * What the visitor just sent, kept in their own tab so the confirmation can show it back.
 * It isn't read from the server: a link to someone's unreviewed text shouldn't exist.
 */
import { formatApproximateRatLine, formatPercentAsTimestamp } from "@/lib/whererat";

const KEY = "whererat:last-sighting";

export type SubmissionReceipt = {
  sightingTitle: string;
  movieTitle: string;
  posterUrl: string;
  /** "2007 · S1 E3 · 42% in · 3 rats" */
  facts: string;
  hasEmail: boolean;
};

export function buildReceipt(data: FormData, runtimeMinutes?: number): SubmissionReceipt {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const percent = `${Number.parseInt(text("timestamp"), 10)}%`;
  const clock = runtimeMinutes ? formatPercentAsTimestamp(percent, runtimeMinutes) : null;
  // The slider is only good to about a minute, so seconds would claim too much.
  const time = clock?.replace(/m \d+s$/, "m") ?? percent;
  const episode = text("imdbKind") === "series" ? `S${text("seasonNumber")} E${text("episodeNumber")}` : "";
  const rats = formatApproximateRatLine(
    Number.parseInt(text("approximateRatCount"), 10) || 1,
    data.getAll("rodentTypes").map(String),
  ).replace("Approx. ", "");
  return {
    sightingTitle: text("sightingTitle"),
    movieTitle: text("movieTitle"),
    posterUrl: text("moviePosterUrl"),
    facts: [text("movieYear"), episode, `${time} in`, rats].filter(Boolean).join(" · "),
    hasEmail: Boolean(text("submitterEmail")),
  };
}

// Storage can be switched off or full; the confirmation just shows less then.
export function saveReceipt(receipt: SubmissionReceipt) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(receipt));
  } catch {}
}

/** The raw string, so React can tell that nothing changed between renders. */
export function readReceipt(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
