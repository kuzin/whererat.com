import type { CSSProperties } from "react";

export type SilhouetteProps = {
  size?: number;
  /** `center` lines up with text beside it; `bottom` stands different animals on one line. */
  align?: "center" | "bottom";
  className?: string;
};

/**
 * A one-color SVG from `public/brand/`, painted in the surrounding text color. Decorative.
 * Crop the file's viewBox to the top and bottom of the drawing, or it won't look centered.
 */
export function Silhouette({ src, size = 24, align = "center", className = "" }: SilhouetteProps & { src: string }) {
  const mask = `url("${src}") ${align} / contain no-repeat`;
  const style: CSSProperties = { width: size, height: size, mask, WebkitMask: mask };
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={style} />;
}
