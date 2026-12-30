import type { CSSProperties } from "react";

/** A one-color SVG from `public/brand/`, painted in the surrounding text color. Decorative. */
export function Silhouette({ src, size = 24, className = "" }: { src: string; size?: number; className?: string }) {
  const mask = `url("${src}") center / contain no-repeat`;
  const style: CSSProperties = { width: size, height: size, mask, WebkitMask: mask };
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={style} />;
}
