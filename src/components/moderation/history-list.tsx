"use client";

import { useState } from "react";
import { HistoryCard } from "@/components/moderation/history-card";
import type { Submission } from "@/lib/whererat";
import { EmptyState } from "@/components/ui/empty-state";
import { PagingBar } from "@/components/ui/paging-bar";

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
  // Items can leave the list while you are on its last page.
  const safePage = Math.min(page, Math.max(1, Math.ceil(items.length / PAGE_SIZE)));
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

      <PagingBar
        label={mode === "approved" ? "Approved pages" : "Denied pages"}
        page={safePage}
        pageSize={PAGE_SIZE}
        total={items.length}
        onPage={setPage}
      />
    </>
  );
}
