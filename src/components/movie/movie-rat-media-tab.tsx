"use client";

import { useEffect, useState } from "react";
import type { ImdbImage, ImdbVideo } from "@/lib/whererat";
import { tabHeaderBorderClass, tabMediaCardClass } from "@/lib/movie-tab-classes";
import { EmptyState } from "@/components/ui/empty-state";

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

/** Shrink an IMDb image URL to a thumbnail. */
function imdbThumb(url: string, width = 320): string {
  return url.replace(/\._V1_.*?(\.\w+)$/, `._V1_UX${width}$1`);
}

/** Strip IMDb size hints to get the largest available image. */
function imdbFull(url: string): string {
  return url.replace(/\._V1_.*?(\.\w+)$/, `._V1_$1`);
}

// ── Image lightbox modal ──────────────────────────────────────────────────────

function NavButton({
  direction,
  onClick,
  disabled,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "prev" ? "Previous image" : "Next image"}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 disabled:opacity-25 disabled:cursor-default"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-5">
        {direction === "prev" ? (
          <path fillRule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
        ) : (
          <path fillRule="evenodd" d="M6.22 4.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1 0 1.06L7.28 11.78a.75.75 0 0 1-1.06-1.06L9.94 8 6.22 5.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
        )}
      </svg>
    </button>
  );
}

function ImageModal({
  images,
  startIndex,
  onClose,
}: {
  images: ImdbImage[];
  startIndex: number;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(startIndex);
  const image = images[idx];
  const hasPrev = idx > 0;
  const hasNext = idx < images.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) setIdx((i) => i - 1);
      if (e.key === "ArrowRight" && hasNext) setIdx((i) => i + 1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, hasPrev, hasNext]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-5">
          <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
        </svg>
      </button>

      {/* Prev / Next — outside the image so they don't affect its click-to-close */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2" onClick={(e) => e.stopPropagation()}>
        <NavButton direction="prev" onClick={() => setIdx((i) => i - 1)} disabled={!hasPrev} />
      </div>
      <div className="absolute right-4 top-1/2 -translate-y-1/2" onClick={(e) => e.stopPropagation()}>
        <NavButton direction="next" onClick={() => setIdx((i) => i + 1)} disabled={!hasNext} />
      </div>

      {/* Image — stop click from bubbling to backdrop */}
      <div
        className="flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image with counter overlaid bottom-right */}
        <div className="relative">
          { }
          <img
            key={image.id}
            src={imdbFull(image.url)}
            alt={image.caption || "Production still"}
            className="block max-h-[85vh] max-w-[80vw] rounded-xl object-contain shadow-overlay"
          />
          <p className="absolute right-2 bottom-2 rounded-lg bg-black/50 px-2 py-0.5 text-xs tabular-nums text-white/70 backdrop-blur-sm">
            {idx + 1} / {images.length}
          </p>
        </div>
        {image.caption ? (
          <p className="mt-3 max-w-[80vw] text-center text-sm text-white/75">{image.caption}</p>
        ) : null}
      </div>
    </div>
  );
}

// ── Video preview modal ───────────────────────────────────────────────────────

function VideoModal({ video, onClose }: { video: ImdbVideo; onClose: () => void }) {
  const href = `https://www.imdb.com/video/${video.id}/`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-5">
          <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
        </svg>
      </button>

      <div className="flex w-full max-w-2xl flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
        {/* Thumbnail */}
        {video.thumbnailUrl ? (
          <div className="relative w-full overflow-hidden rounded-xl shadow-overlay">
            { }
            <img
              src={imdbThumb(video.thumbnailUrl, 800)}
              alt={video.name}
              className="aspect-video w-full object-cover"
            />
            {video.runtimeSeconds != null ? (
              <span className="absolute bottom-2 right-2 rounded-lg bg-black/70 px-2 py-0.5 text-xs font-bold tabular-nums text-white backdrop-blur-sm">
                {formatDuration(video.runtimeSeconds)}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Title + Watch button */}
        <div className="flex w-full flex-col items-center gap-3 text-center">
          {video.contentType ? (
            <span className="rounded-lg bg-white/10 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white/60">
              {video.contentType}
            </span>
          ) : null}
          <p className="text-base font-semibold text-white">{video.name}</p>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--movie-accent,#ea580c)_78%,white)] px-5 py-2.5 text-sm font-bold text-[var(--movie-accent-ink,#1a1209)] transition hover:bg-[color-mix(in_srgb,var(--movie-accent,#ea580c)_68%,white)]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-4">
              <path d="M8 5v14l11-7z" transform="scale(0.667)" />
              <path fillRule="evenodd" d="M4.75 2a.75.75 0 0 0 0 1.5h4.19L2.22 10.22a.75.75 0 1 0 1.06 1.06L10 4.56v4.19a.75.75 0 0 0 1.5 0V2.75A.75.75 0 0 0 10.75 2H4.75Z" clipRule="evenodd" />
            </svg>
            Watch on IMDb
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Video card ────────────────────────────────────────────────────────────────

function VideoCard({ video, palette }: { video: ImdbVideo; palette: boolean }) {
  const [open, setOpen] = useState(false);
  const cardBase = `${tabMediaCardClass(palette)} transition-shadow group cursor-pointer`;

  return (
    <>
      {open ? <VideoModal video={video} onClose={() => setOpen(false)} /> : null}
      <button type="button" onClick={() => setOpen(true)} className={`flex w-full flex-col text-left no-underline ${cardBase}`}>
        <div className="relative aspect-video w-full overflow-hidden bg-stone-900">
          {video.thumbnailUrl ? (

            <img
              src={imdbThumb(video.thumbnailUrl, 400)}
              alt={video.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="text-4xl opacity-40" aria-hidden>▶</span>
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white shadow-overlay">
              <span className="ml-0.5 text-xl" aria-hidden>▶</span>
            </div>
          </div>
          {video.runtimeSeconds != null ? (
            <span className="absolute bottom-1.5 right-2 rounded-lg bg-black/75 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white">
              {formatDuration(video.runtimeSeconds)}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1 p-3">
          {video.contentType ? (
            <span
              className={`w-fit rounded-lg px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider ${palette
                ? "bg-[color-mix(in_srgb,var(--movie-accent)_18%,rgb(220_210_198))] text-stone-700 dark:bg-[color-mix(in_srgb,var(--movie-accent)_20%,rgb(50_40_30))] dark:text-stone-200"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                }`}
            >
              {video.contentType}
            </span>
          ) : null}
          <p className="line-clamp-2 text-xs font-semibold leading-snug text-stone-800 group-hover:underline dark:text-stone-200">
            {video.name}
          </p>
        </div>
      </button>
    </>
  );
}

// ── Image card (masonry item) ─────────────────────────────────────────────────

function ImageCard({
  image,
  index,
  palette,
  onOpen,
}: {
  image: ImdbImage;
  index: number;
  palette: boolean;
  onOpen: (index: number) => void;
}) {
  const cardBase = `${tabMediaCardClass(palette)} transition-shadow group cursor-zoom-in`;

  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      className={`block w-full text-left ${cardBase} mb-4 break-inside-avoid`}
      aria-label={image.caption || "View production still"}
    >
      { }
      <img
        src={imdbThumb(image.url, 400)}
        alt={image.caption || ""}
        className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        loading="lazy"
      />
    </button>
  );
}

// ── YouTube modal ─────────────────────────────────────────────────────────────

function YoutubeModal({ videoKey, onClose }: { videoKey: string; onClose: () => void }) {
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&rel=0&modestbranding=1`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close video"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-5">
          <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
        </svg>
      </button>

      {/* Player */}
      <div
        className="w-full max-w-4xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-xl shadow-overlay">
          <iframe
            src={embedUrl}
            title="Movie trailer"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

// ── YouTube trailer thumbnail ─────────────────────────────────────────────────

function YoutubeTrailerEmbed({ videoKey, palette }: { videoKey: string; palette: boolean }) {
  const [open, setOpen] = useState(false);
  const thumbUrl = `https://img.youtube.com/vi/${videoKey}/maxresdefault.jpg`;
  const cardBase = tabMediaCardClass(palette);

  return (
    <>
      {open ? <YoutubeModal videoKey={videoKey} onClose={() => setOpen(false)} /> : null}
      <div className={`${cardBase} overflow-hidden`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-stone-900"
          aria-label="Play trailer"
        >
          { }
          <img
            src={thumbUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-black/30 transition-opacity duration-200 group-hover:bg-black/20" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-red-600 shadow-overlay transition-transform duration-200 group-hover:scale-110">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" className="ml-1 size-8">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/70 px-2 py-0.5 text-xs font-bold text-white">
            Official Trailer
          </span>
        </button>
      </div>
    </>
  );
}

// ── Main tab component ────────────────────────────────────────────────────────

type Props = {
  videos: ImdbVideo[];
  images: ImdbImage[];
  youtubeTrailerKey?: string;
  palette: boolean;
};

export function MovieRatMediaTab({ videos, images, youtubeTrailerKey, palette }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const headerBorder = tabHeaderBorderClass(palette);
  const sectionTitle = "wr-display mb-4 text-xl font-bold tracking-tight text-stone-950 dark:text-stone-50";
  const divider = `my-8 border-t ${headerBorder}`;
  const hasContent = youtubeTrailerKey || videos.length > 0 || images.length > 0;

  return (
    <div>
      {lightboxIndex !== null ? (
        <ImageModal images={images} startIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      ) : null}

      <header className={`mb-6 border-b pb-4 ${headerBorder}`}>
        <div className="flex min-h-12 items-center">
          <h2 className="wr-title-section text-stone-950 dark:text-stone-50">
            Media
          </h2>
        </div>
      </header>

      {!hasContent ? (
        <EmptyState title="No media yet">Resync to pull photos and videos from IMDb.</EmptyState>
      ) : (
        <div>
          {/* YouTube trailer — shown inline when available */}
          {youtubeTrailerKey ? (
            <section className={videos.length > 0 || images.length > 0 ? "mb-8" : ""}>
              <p className={sectionTitle}>Trailer</p>
              <YoutubeTrailerEmbed videoKey={youtubeTrailerKey} palette={palette} />
            </section>
          ) : null}

          {youtubeTrailerKey && (videos.length > 0 || images.length > 0) ? (
            <div className={divider} />
          ) : null}

          {videos.length > 0 ? (
            <section>
              <p className={sectionTitle}>Videos ({videos.length})</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {videos.map((video) => (
                  <VideoCard key={video.id} video={video} palette={palette} />
                ))}
              </div>
            </section>
          ) : null}

          {videos.length > 0 && images.length > 0 ? (
            <div className={divider} />
          ) : null}

          {images.length > 0 ? (
            <section>
              <p className={sectionTitle}>Photos ({images.length})</p>
              {/* CSS columns masonry — no JS layout needed */}
              <div className="columns-2 gap-4 sm:columns-3">
                {images.map((image, i) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    index={i}
                    palette={palette}
                    onOpen={setLightboxIndex}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
