"use client";

import Image from "next/image";
import { useState } from "react";
import { RatMark, ratPoseFor } from "@/components/ui/rat-mark";

/**
 * A movie poster that falls back to the logo rat when the image is missing or no longer loads
 * (IMDb sometimes retires poster URLs).
 */
export function MoviePoster({
  src,
  alt,
  width,
  height,
  className = "",
  title,
  sizes,
  priority,
  decorative = false,
}: {
  src: string | undefined;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Shown under the rat in the fallback. Leave out where the poster is too small for text. */
  title?: string;
  sizes?: string;
  priority?: boolean;
  /** Background artwork: when it fails, leave the space empty instead of drawing the rat. */
  decorative?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();

  if (!src || src === "N/A" || failedSrc === src) {
    if (decorative) return null;
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={`flex flex-col items-center justify-center gap-3 overflow-hidden bg-stone-200 text-center dark:bg-stone-800 ${className}`}
      >
        <RatMark pose={ratPoseFor(title ?? src ?? "")} size={title ? 48 : 20} />
        {title ? (
          <span className="wr-title-sm line-clamp-3 px-3 text-stone-800 dark:text-stone-100">{title}</span>
        ) : null}
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
