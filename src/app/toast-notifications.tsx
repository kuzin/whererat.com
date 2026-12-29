"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircleIcon, CloseIcon, InfoIcon, WarningIcon } from "@/components/ui/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type ToastTone = "success" | "error" | "info";

/**
 * Keep the title to what happened, and add a body only when it says something the title doesn't.
 * Form problems (login, submit) are shown in the form instead, where they stay on screen.
 */
const toastMessages: Record<string, { title: string; body?: string; tone: ToastTone }> = {
  queued: { title: "Sighting sent", body: "Thanks! A moderator will take a look.", tone: "success" },
  approved: { title: "Sighting published", body: "It’s live on the site now.", tone: "success" },
  missing: { title: "Missing details", body: "Fill in the required fields, then submit again.", tone: "error" },
  "profile-updated": { title: "Profile saved", tone: "success" },
  "password-updated": { title: "Password changed", tone: "success" },
  "password-invalid": { title: "Password not changed", body: "Check your current password and that both new ones match.", tone: "error" },
  "logged-in": { title: "Logged in", tone: "success" },
  "logged-out": { title: "Logged out", tone: "info" },
  "moderation-saved": { title: "Edits saved", body: "The sighting is still waiting for review.", tone: "success" },
  "moderation-requeued": { title: "Back in the queue", tone: "info" },
  "invalid-movie": { title: "Title not saved", body: "It needs a title and an IMDb ID like tt1234567.", tone: "error" },
  "moderation-stale": { title: "Already handled", body: "Another tab or moderator got there first. Nothing was changed.", tone: "info" },
  "invalid-sighting": { title: "Not approved", body: "It needs a title, a time in the film and a description.", tone: "error" },
  "movie-saved": { title: "Movie saved", tone: "success" },
  "sighting-saved": { title: "Sighting saved", tone: "success" },
  "sighting-not-live": { title: "Sighting not saved", body: "It was denied or sent back to the queue while you were editing.", tone: "error" },
  "sighting-images-saved": { title: "Images saved", tone: "success" },
  "sighting-images-missing": { title: "Images not saved", body: "The sighting may have been deleted or sent back to the queue.", tone: "error" },
  "resync-success": { title: "Refreshed from IMDb", tone: "success" },
  "resync-complete": { title: "Refreshed from IMDb", tone: "success" }, // body and tone filled in below
  "resync-all-complete": { title: "All titles refreshed", tone: "success" }, // body filled in below
  "resync-failed": { title: "Couldn’t refresh", body: "OMDb didn’t answer. Try again later, or check the API key.", tone: "error" },
  "resync-no-key": { title: "OMDb isn’t set up", body: "Set OMDB_API_KEY to refresh titles.", tone: "info" },
  "moderation-approved": { title: "Sighting approved", body: "It’s live on the site now.", tone: "success" },
  "moderation-rejected": { title: "Sighting denied", body: "You can find it under Denied.", tone: "info" },
  "user-created": { title: "User created", body: "Send them their username and password yourself.", tone: "success" },
  "user-updated": { title: "User saved", tone: "success" },
  "user-deleted": { title: "User deleted", tone: "info" },
  "news-created": { title: "Post created", tone: "success" },
  "news-updated": { title: "Post saved", tone: "success" },
  "news-published": { title: "Post published", tone: "success" },
  "news-unpublished": { title: "Post unpublished", body: "It’s a draft again.", tone: "info" },
  "news-deleted": { title: "Post deleted", tone: "info" },
  "newsletter-sent": { title: "Newsletter sent", body: "It’s on its way to subscribers.", tone: "success" },
  "newsletter-empty": { title: "No posts selected", body: "Pick at least one published post.", tone: "info" },
  "newsletter-no-subscribers": { title: "No subscribers yet", body: "Nobody has signed up for the newsletter.", tone: "info" },
  "newsletter-test-sent": { title: "Test sent", body: "Check your inbox.", tone: "success" },
  error: { title: "Something went wrong", body: "Please try again.", tone: "error" },
};

const toneIcon: Record<ToastTone, { Icon: typeof InfoIcon; className: string }> = {
  success: { Icon: CheckCircleIcon, className: "text-green-700 dark:text-green-400" },
  error: { Icon: WarningIcon, className: "text-red-700 dark:text-red-400" },
  info: { Icon: InfoIcon, className: "text-stone-500 dark:text-stone-400" },
};

/** Problems stay up longer, since there is something to read and do. */
const SHOW_MS: Record<ToastTone, number> = { success: 4500, info: 5500, error: 9000 };

export function ToastNotifications() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isVisible, setIsVisible] = useState(false);
  const toastKey = searchParams.get("toast") ?? searchParams.get("status") ?? searchParams.get("error");
  const toast = useMemo(() => {
    if (!toastKey) return undefined;
    const base = Object.hasOwn(toastMessages, toastKey) ? toastMessages[toastKey] : undefined;
    if (!base) return undefined;

    if (toastKey === "resync-all-complete") {
      const synced = Number(searchParams.get("synced") ?? 0);
      const errors = Number(searchParams.get("errors") ?? 0);
      const lines: string[] = [];
      lines.push(`${synced} ${synced === 1 ? "movie" : "movies"} refreshed`);
      if (errors > 0) {
        lines.push(`${errors} ${errors === 1 ? "movie" : "movies"} failed. The server logs say why.`);
      }
      return { ...base, body: lines.join("\n") };
    }

    if (toastKey === "resync-complete") {
      const lines: string[] = [];

      // Metadata
      if (searchParams.get("meta") === "1") lines.push("Details updated");

      // TMDB banner
      const tmdbBannerStatus = searchParams.get("tmdbbanner");
      let tmdbWarning = false;
      if (tmdbBannerStatus === "ok") {
        lines.push("Banner updated");
      } else if (tmdbBannerStatus === "failed" || tmdbBannerStatus === "not-configured") {
        tmdbWarning = true;
        lines.push("No banner found, so it uses the poster");
      }

      return {
        ...base,
        tone: tmdbWarning ? "info" : base.tone,
        body: lines.join("\n"),
      };
    }

    return base;
  }, [toastKey, searchParams]);

  const dismiss = useCallback(() => {
    setIsVisible(false);
    const next = new URLSearchParams(searchParams.toString());
    next.delete("toast");
    next.delete("status");
    next.delete("error");
    next.delete("facts");
    next.delete("trivia");
    next.delete("meta");
    next.delete("reviews");
    next.delete("ratreviews");
    next.delete("related");
    next.delete("videos");
    next.delete("images");
    next.delete("synced");
    next.delete("errors");
    next.delete("tmdbbanner");
    next.delete("changed");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [searchParams, router, pathname]);

  useEffect(() => {
    if (!toast) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsVisible(false);
      return;
    }

    setIsVisible(true);

    const timeout = window.setTimeout(dismiss, SHOW_MS[toast.tone]);

    return () => window.clearTimeout(timeout);
  }, [toast, dismiss]);

  if (!toast || !isVisible) {
    return null;
  }

  const { Icon, className: iconClass } = toneIcon[toast.tone];
  const lines = (toast.body ?? "").split("\n").filter(Boolean);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),5rem)] z-[9999] flex justify-end px-4 sm:px-6">
      <div
        role="status"
        aria-live="polite"
        className="wr-toast pointer-events-auto flex w-full gap-3 rounded-xl border border-[var(--wr-input-border)] bg-[var(--wr-card-bg)] py-3 pl-4 pr-2 shadow-overlay sm:w-auto sm:min-w-64 sm:max-w-sm"
      >
        <Icon size={20} className={`mt-1.5 shrink-0 ${iconClass}`} />
        <div className="min-w-0 flex-1 py-1.5 text-sm leading-5">
          <p className="font-bold text-stone-950 dark:text-stone-50">{toast.title}</p>
          {lines.map((line) => (
            <p key={line} className="mt-0.5 text-stone-600 dark:text-stone-300">{line}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-[var(--wr-inset-bg)] hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
          aria-label="Dismiss notification"
        >
          <CloseIcon size={16} />
        </button>
      </div>
    </div>
  );
}
