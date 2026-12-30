"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@radix-ui/react-tooltip";
import {
  formatApproximateRatLine,
  getRatPresenceScale,
  rodentSwarmNoun,
} from "@/lib/whererat";
import { RodentMeter } from "@/components/ui/rodent-meter";

export function SightingRatPresenceVisual({
  estimatedCount,
  rodentTypes,
  className = "",
}: {
  estimatedCount: number;
  rodentTypes?: string[];
  className?: string;
}) {
  const scale = getRatPresenceScale(estimatedCount, rodentSwarmNoun(rodentTypes));
  const line = formatApproximateRatLine(estimatedCount, rodentTypes);

  return (
    <div className={`inline-flex shrink-0 items-center ${className}`}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={`On-screen presence: ${scale.caption}. ${line}.`}
            className="inline-flex h-9 cursor-help touch-manipulation items-end pb-2 rounded-lg border border-transparent bg-transparent px-2 text-base leading-none outline-none hover:border-stone-400/30 focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/35 dark:hover:border-white/15"
          >
            <RodentMeter types={rodentTypes} filled={scale.slotsFilled} size={16} />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="end"
          sideOffset={12}
          collisionPadding={16}
          className="z-[100] w-[calc(100vw-2rem)] max-w-[16rem] rounded-lg border border-[var(--wr-card-border)] bg-[var(--wr-card-bg)] px-3 py-2 text-left text-xs text-stone-900 shadow-control sm:w-auto dark:text-stone-100"
        >
          <p className="text-xs font-bold text-stone-600 dark:text-stone-400">
            On-screen intensity
          </p>
          <p className="mt-1 text-sm font-semibold tracking-tight text-stone-950 dark:text-stone-50">
            {scale.caption}
          </p>
          <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
            {scale.sublabel}
          </p>
          <p className="mt-1 tabular-nums text-stone-700 dark:text-stone-300">
            {line}
          </p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
