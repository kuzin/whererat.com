import { RatMark } from "@/components/ui/rat-mark";
import { RodentTypeIcon } from "@/components/ui/rodent-type-icon";

const SLOTS = 6;

/**
 * Six animals of one type, filled in brand orange to show how crowded a scene is.
 * `size` is the height of the logo rat, as in `RatMark`.
 */
export function RodentMeter({ type, filled, size }: { type: string; filled: number; size: number }) {
  return (
    <span className="inline-flex shrink-0 items-end gap-[0.25em]" style={{ fontSize: size }} aria-hidden>
      {Array.from({ length: SLOTS }).map((_, i) => (
        <span
          key={i}
          className={`transition-opacity duration-200 ${i < filled ? "opacity-100" : "opacity-20 [--wr-brand-mark:currentColor]"}`}
        >
          {type === "rat" ? (
            <RatMark pose={i % 2 ? "stand" : "sit"} size={size} facing="right" />
          ) : (
            <RodentTypeIcon
              type={type}
              size={Math.round(size * 1.2)}
              align="bottom"
              className="block text-[var(--wr-brand-mark)]"
            />
          )}
        </span>
      ))}
    </span>
  );
}
