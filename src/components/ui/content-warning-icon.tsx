import { Silhouette, type SilhouetteProps } from "@/components/ui/silhouette";
import { CONTENT_WARNING_OPTIONS } from "@/lib/whererat";

/**
 * Silhouette for a content warning, in the same style as `RodentTypeIcon`. Files are in
 * `public/brand/warnings/`; a warning someone typed in themselves gets the warning triangle.
 */
export function ContentWarningIcon({ warning, ...props }: SilhouetteProps & { warning: string }) {
  const id = CONTENT_WARNING_OPTIONS.some((option) => option.id === warning) ? warning : "other";
  return <Silhouette src={`/brand/warnings/${id}.svg`} {...props} />;
}
