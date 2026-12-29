"use client";

import { Children, useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

type Tab = { id: string; label: string };

export function MovieTabsShell({
  tabs,
  sidebarContent,
  children,
}: {
  tabs: Tab[];
  sidebarContent: ReactNode;
  children: ReactNode | ReactNode[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const panels = Children.toArray(children);

  const tabParam = searchParams.get("tab");
  const activeIdx = Math.max(0, tabs.findIndex((t) => t.id === tabParam));

  // On phones the row scrolls sideways: keep the chosen tab in view without moving the page.
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.children[activeIdx] as HTMLElement | undefined;
    if (!list || !tab) return;
    list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
  }, [activeIdx]);

  function setActiveIdx(idx: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (idx === 0) {
      params.delete("tab");
    } else {
      params.set("tab", tabs[idx].id);
    }
    const qs = params.toString();
    router.replace(pathname + (qs ? `?${qs}` : ""), { scroll: false });
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (activeIdx === last ? 0 : activeIdx + 1)
      : event.key === "ArrowLeft" ? (activeIdx === 0 ? last : activeIdx - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : undefined;
    if (next === undefined) return;
    event.preventDefault();
    setActiveIdx(next);
    (listRef.current?.children[next] as HTMLElement | undefined)?.focus({ preventScroll: true });
  }

  // The active tab and the panel under it share one color, so they read as one surface.
  const panelBg = "bg-[var(--wr-card-bg)]";

  return (
    <>
      {/* The tabs sit on the bottom edge of the artwork above. */}
      <div
        ref={listRef}
        role="tablist"
        aria-label="About this title"
        className="relative z-10 -mt-12 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 lg:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab, i) => {
          const isActive = i === activeIdx;
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIdx(i)}
              onKeyDown={onKeyDown}
              className={`h-12 shrink-0 whitespace-nowrap rounded-t-xl px-4 text-sm font-bold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-5 sm:text-base ${isActive
                ? `${panelBg} text-stone-950 dark:text-stone-50`
                : "bg-stone-950/70 text-stone-200 hover:bg-stone-950/90 hover:text-white"
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className={`grid gap-10 p-4 pt-6 sm:p-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12 lg:p-10 ${panelBg}`}>
        <div className="min-w-0">
          {panels.map((panel, i) => (
            <div
              key={i}
              id={tabs[i] ? `${baseId}-panel-${tabs[i].id}` : undefined}
              aria-labelledby={tabs[i] ? `${baseId}-tab-${tabs[i].id}` : undefined}
              hidden={i !== activeIdx}
              role="tabpanel"
            >
              {panel}
            </div>
          ))}
        </div>
        <aside className="flex min-w-0 flex-col gap-6 border-t border-[var(--wr-divider)] pt-8 lg:border-t-0 lg:pt-0">
          {sidebarContent}
        </aside>
      </div>
    </>
  );
}
