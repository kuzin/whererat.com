"use client";

import { SelectMenu } from "@/components/ui/select-menu";
import { Children, type ReactNode } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

type Tab = { id: string; label: string };

export function MovieTabsShell({
  tabs,
  palette,
  sidebarContent,
  children,
}: {
  tabs: Tab[];
  palette: boolean;
  sidebarContent: ReactNode;
  children: ReactNode | ReactNode[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const panels = Children.toArray(children);

  const tabParam = searchParams.get("tab");
  const activeIdx = Math.max(0, tabs.findIndex((t) => t.id === tabParam));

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

  // ── Colour tokens ────────────────────────────────────────────────────────
  // Active bg must exactly match the panel background so the tab "sits on" it.
  // Palette light  → var(--movie-wash)      = gradient 0% stop of .movie-page-palette-bg
  // Palette dark   → var(--movie-wash-dark) = gradient 0% stop of .dark .movie-page-palette-bg
  // No palette     → the plain card background
  const activeBg = palette
    ? "bg-[var(--movie-wash,#fffbeb)] dark:bg-[color-mix(in_srgb,var(--movie-accent)_24%,rgb(12_9_7))]"
    : "bg-[var(--wr-card-bg)]";

  const activeText = "text-stone-900 dark:text-stone-50";

  // Active border: visible on top/left/right; bottom colour matches bg → invisible seam.
  const activeBorder = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_55%,rgb(28_25_23/0.85))] dark:border-white/18"
    : "border-stone-950/85 dark:border-white/18";
  const activeBottomBorder = palette
    ? "[border-bottom-color:var(--movie-wash,#fffbeb)] dark:[border-bottom-color:color-mix(in_srgb,var(--movie-accent)_24%,rgb(12_9_7))]"
    : "[border-bottom-color:var(--wr-card-bg)]";

  // Inactive: warm mid-tone — dark enough to recede against the hero, light
  // enough to read comfortably. Mixes the accent in at ~35% over a mid-dark base.
  const inactiveBg = palette
    ? "bg-[color-mix(in_srgb,var(--movie-accent)_42%,rgb(18_12_6))]"
    : "bg-stone-700/80";
  const inactiveText = palette
    ? "text-[color-mix(in_srgb,var(--movie-accent)_45%,rgb(230_215_198))]"
    : "text-stone-200";

  // Hover: visibly lighter + brighter text — feels responsive without being jarring.
  const inactiveHoverBg = palette
    ? "hover:bg-[color-mix(in_srgb,var(--movie-accent)_52%,rgb(24_16_8))]"
    : "hover:bg-stone-600/90";
  const inactiveHoverText = palette
    ? "hover:text-[color-mix(in_srgb,var(--movie-accent)_30%,rgb(255_248_238))]"
    : "hover:text-white";

  // Active-press: a touch darker so the click registers visually.
  const inactiveActiveBg = palette
    ? "active:bg-[color-mix(in_srgb,var(--movie-accent)_32%,rgb(12_8_4))]"
    : "active:bg-stone-800";

  // Mobile select colours — mirrors the inactive tab palette so it feels
  // like a sibling of the tab bar rather than a foreign form element.
  const selectBg = palette
    ? "bg-[color-mix(in_srgb,var(--movie-accent)_42%,rgb(18_12_6))]"
    : "bg-stone-700/80";
  const selectText = palette
    ? "text-[color-mix(in_srgb,var(--movie-accent)_45%,rgb(230_215_198))]"
    : "text-stone-200";
  const selectBorder = palette
    ? "border-[color-mix(in_srgb,var(--movie-accent)_55%,rgb(28_25_23/0.85))]"
    : "border-stone-950/85";
  const focusRing = palette
    ? "focus-visible:ring-[color-mix(in_srgb,var(--movie-accent,#ea580c)_50%,transparent)]"
    : "focus-visible:ring-amber-400/70";

  return (
    <>
      {/* ── Folder tab bar — desktop only (sm:flex) ─────────────────────────
       *  -mt-[52px] + h-[52px]: tab bar renders entirely inside the hero,
       *  with the tab bottoms flush against the hero's border-b.
       *  The active tab's invisible bottom border covers that 1px seam.
       * ──────────────────────────────────────────────────────────────────*/}
      <div className="relative z-10 -mt-[52px] hidden items-end justify-center px-6 sm:flex lg:justify-start lg:px-10">
        <div className="flex items-end gap-2" role="tablist">
          {tabs.map((tab, i) => {
            const isActive = i === activeIdx;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIdx(i)}
                className={[
                  "h-[52px] cursor-pointer rounded-t-xl px-3 text-xs font-bold tracking-tight whitespace-nowrap sm:px-5 sm:text-sm md:px-6 md:text-base",
                  // Only animate color/shadow — never geometry — so there's no size flash or movement
                  "transition-[background-color,color,box-shadow,border-color] duration-150",
                  `focus-visible:outline-none focus-visible:ring-2 ${focusRing} focus-visible:ring-offset-1`,
                  // Both states keep a border so the box size never changes on switch
                  "border",
                  isActive
                    ? [
                      activeBorder,
                      activeBottomBorder,
                      activeBg,
                      activeText,
                    ].join(" ")
                    : [
                      // Transparent border — same box size as active, invisible edge
                      "border-transparent",
                      "-translate-y-px",
                      inactiveBg,
                      inactiveText,
                      inactiveHoverBg,
                      inactiveHoverText,
                      inactiveActiveBg,
                    ].join(" "),
                ].join(" ")}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Mobile tab selector — hidden on sm+ ─────────────────────────
       *  Sits just below the hero border (no negative margin) so it never
       *  overlaps the poster/hero image on small screens.               */}
      <div className={`sm:hidden px-4 py-3 ${selectBg}`}>
        <SelectMenu
          label="Select tab"
          value={String(activeIdx)}
          onChange={(next) => setActiveIdx(Number(next))}
          options={tabs.map((tab, i) => ({ value: String(i), label: tab.label }))}
          className={`w-full font-bold ${selectBg} ${selectText} ${selectBorder}`}
        />
      </div>

      {/* ── Two-column content grid ─────────────────────────────────────
       *  Explicit background pinned to the same value as the active tab so
       *  the seam between tab button and content is guaranteed flush.      */}
      <div className={`grid gap-10 p-6 lg:grid-cols-[1fr_minmax(0,20rem)] lg:gap-10 lg:p-10 ${activeBg}`}>
        <aside
          className={`order-2 flex min-w-0 flex-col gap-8 lg:order-2 lg:border-l lg:pl-11 lg:pt-0.5 ${palette
            ? "lg:border-[color-mix(in_srgb,var(--movie-accent)_25%,transparent)]"
            : "lg:border-stone-900/22 dark:lg:border-white/18"
            }`}
        >
          {sidebarContent}
        </aside>

        <div className="order-1 min-w-0 lg:order-1">
          {panels.map((panel, i) => (
            <div key={i} hidden={i !== activeIdx} role="tabpanel">
              {panel}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
