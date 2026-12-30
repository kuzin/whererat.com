import { Silhouette, type SilhouetteProps } from "@/components/ui/silhouette";
import { OTHER_RODENT_ID, RODENT_TYPE_OPTIONS } from "@/lib/whererat";

/**
 * Silhouette for a kind of rodent, drawn to match the logo rat. Files are in
 * `public/brand/rodents/`, one per id in `RODENT_TYPE_OPTIONS` plus a paw print for "other".
 * It takes the color of the text around it, and is decorative: put the name next to it.
 */
export function RodentTypeIcon({ type, ...props }: SilhouetteProps & { type: string }) {
  const id = RODENT_TYPE_OPTIONS.some((option) => option.id === type) ? type : OTHER_RODENT_ID;
  return <Silhouette src={`/brand/rodents/${id}.svg`} {...props} />;
}
