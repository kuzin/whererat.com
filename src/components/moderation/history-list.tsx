"use client";

import { useState } from "react";
import { HistoryCard } from "@/components/moderation/history-card";
import type { Submission } from "@/lib/whererat";
import { EmptyState } from "@/components/ui/empty-state";

const PAGE_SIZE = 20;

type HistoryItem = {
  submission: Submission;
  reviewerName?: string;
  viewHref?: string;
};

export function HistoryList({
  items,
  mode,
  rereviewAction,
  removeAction,
}: {
  items: HistoryItem[];
  mode: "approved" | "denied";
  rereviewAction: (formData: FormData) => void | Promise<void>;
  removeAction: (formData: FormData) => void | Promise<void>;
}) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const slice = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (items.length === 0) {
    return (
      <EmptyState title="Quiet burrow. No crumbs.">{mode === "approved"
            ? "Approved sightings will appear here once you publish a submission."
            : "Denied submissions will appear here for reference and possible re-review."}</EmptyState>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {slice.map((item) => (
          <HistoryCard
            key={item.submission.id}
            submission={item.submission}
            historyTab={mode}
            reviewerName={item.reviewerName}
            viewHref={item.viewHref}
            returnTo="/moderation"
            rereviewAction={rereviewAction}
            removeAction={removeAction}
          />
        ))}
      </div>

      {pageCount > 1 ? (
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="wr-btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>
          <p className="text-sm font-semibold text-stone-600 dark:text-stone-300">
            Page {safePage} of {pageCount}
          </p>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={safePage === pageCount}
            className="wr-btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      ) : null}
    </>
  );
}
