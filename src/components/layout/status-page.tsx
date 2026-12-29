import type { ReactNode } from "react";
import { RatMark, type RatPose } from "@/components/ui/rat-mark";

/** Centered one-message page: not found, errors, and the email subscribe/unsubscribe results. */
export function StatusPage({
  title,
  children,
  actions,
  pose = "look",
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  pose?: RatPose;
}) {
  return (
    <main className="wr-page-shell flex flex-1 flex-col items-center justify-center py-16 text-center">
      <div className="wr-card w-full max-w-lg px-6 py-12 sm:px-10">
        <RatMark pose={pose} size={64} className="mx-auto" />
        <h1 className="wr-title-page mt-6 text-stone-950 dark:text-stone-50">{title}</h1>
        <p className="mt-3 leading-relaxed text-stone-600 dark:text-stone-300">{children}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
      </div>
    </main>
  );
}
