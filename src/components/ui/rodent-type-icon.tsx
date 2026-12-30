import type { CSSProperties } from "react";
import { OTHER_RODENT_ID, RODENT_TYPE_OPTIONS } from "@/lib/whererat";

/**
 * Silhouette for a kind of rodent, drawn to match the logo rat. Files are in
 * `public/brand/rodents/`, one per id in `RODENT_TYPE_OPTIONS` plus a paw print for "other".
 * It takes the color of the text around it, and is decorative: put the name next to it.
 */
export function RodentTypeIcon({
  type,
  size = 24,
  className = "",
}: {
  type: string;
  size?: number;
  className?: string;
}) {
  const id = RODENT_TYPE_OPTIONS.some((option) => option.id === type) ? type : OTHER_RODENT_ID;
  const mask = `url("/brand/rodents/${id}.svg") center / contain no-repeat`;
  const style: CSSProperties = { width: size, height: size, mask, WebkitMask: mask };
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={style} />;
}
