import { RatMark } from "@/components/ui/rat-mark";
import { RodentTypeIcon } from "@/components/ui/rodent-type-icon";

const SLOTS = 6;

/**
 * Six animals, filled in brand orange to show how crowded a scene is. The animals follow the
 * rodent types; several types take turns, and enough are filled that each one shows up in orange.
 * `size` is the height of the logo rat, as in `RatMark`.
 */
export function RodentMeter({ types, filled, size }: { types?: string[]; filled: number; size: number }) {
  const kinds = types?.length ? types : ["rat"];
  const ratsOnly = kinds.every((kind) => kind === "rat");
  const lit = Math.max(filled, Math.min(kinds.length, SLOTS));

  return (
    <span className="inline-flex shrink-0 items-end gap-[0.25em]" style={{ fontSize: size }} aria-hidden>
      {Array.from({ length: SLOTS }).map((_, i) => (
        <span
          key={i}
          className={`transition-opacity duration-200 ${i < lit ? "opacity-100" : "opacity-20 [--wr-brand-mark:currentColor]"}`}
        >
          {ratsOnly ? (
            <RatMark pose={i % 2 ? "stand" : "sit"} size={size} facing={i % 4 > 1 ? "left" : "right"} />
          ) : (
            <RodentTypeIcon
              type={kinds[i % kinds.length]}
              size={Math.round(size * 1.2)}
              className={`block text-[var(--wr-brand-mark)] ${i % 4 > 1 ? "-scale-x-100" : ""}`}
            />
          )}
        </span>
      ))}
    </span>
  );
}
