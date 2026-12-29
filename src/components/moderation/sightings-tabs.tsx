"use client";

import { useState, type ReactNode } from "react";

type TabId = "pending" | "approved" | "denied";

export function SightingsTabs({
  pendingCount,
  approvedCount,
  deniedCount,
  pendingContent,
  approvedContent,
  deniedContent,
}: {
  pendingCount: number;
  approvedCount: number;
  deniedCount: number;
  pendingContent: ReactNode;
  approvedContent: ReactNode;
  deniedContent: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("pending");

  const tabs: Array<{ id: TabId; label: string; count: number; dotClass: string }> = [
    { id: "pending", label: "Pending", count: pendingCount, dotClass: "bg-yellow-500 dark:bg-yellow-400" },
    { id: "approved", label: "Approved", count: approvedCount, dotClass: "bg-emerald-500 dark:bg-emerald-400" },
    { id: "denied", label: "Denied", count: deniedCount, dotClass: "bg-rose-500 dark:bg-rose-400" },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="wr-title-section text-stone-950 dark:text-stone-50">Sightings</h2>
        <div
          role="tablist"
          aria-label="Sighting status"
          className="flex rounded-xl gap-1 border border-[var(--wr-input-border)] bg-[var(--wr-card-bg)] p-1"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm sm:px-3 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-950/40 focus-visible:ring-offset-2 dark:focus-visible:ring-amber-400/55 dark:focus-visible:ring-offset-stone-900 ${
                  active
                    ? "wr-selected"
                    : "text-stone-700 hover:text-stone-900 dark:text-stone-200 dark:hover:text-white"
                }`}
              >
                <span aria-hidden className={`inline-block h-2 w-2 rounded-full max-sm:hidden ${t.dotClass}`} />
                {t.label} ({t.count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6" role="tabpanel" hidden={tab !== "pending"}>
        {pendingContent}
      </div>
      <div className="mt-6" role="tabpanel" hidden={tab !== "approved"}>
        {approvedContent}
      </div>
      <div className="mt-6" role="tabpanel" hidden={tab !== "denied"}>
        {deniedContent}
      </div>
    </>
  );
}
