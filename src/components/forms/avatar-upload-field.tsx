"use client";

import Image from "next/image";
import { useRef, useState, type DragEvent } from "react";

const ACCEPTED_MIME_TYPES = "image/jpeg,image/png,image/webp,image/gif";

/**
 * Picks a profile picture for the form it sits in, or for the form with id `form` when it sits
 * outside it (then it also brings its own save button). `stacked` suits a narrow column.
 */
export function AvatarUploadField({
  initialAvatarUrl,
  displayName,
  form,
  stacked = false,
}: {
  initialAvatarUrl: string;
  displayName: string;
  form?: string;
  stacked?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState(initialAvatarUrl);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | undefined>();

  const syncFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const dropped = Array.from(event.dataTransfer.files).find((file) =>
      ACCEPTED_MIME_TYPES.split(",").includes(file.type),
    );
    if (!dropped || !inputRef.current) return;

    const transfer = new DataTransfer();
    transfer.items.add(dropped);
    inputRef.current.files = transfer.files;
    syncFile(dropped);
  };

  return (
    <div className="grid gap-3">
      <input name="currentAvatarUrl" type="hidden" form={form} value={initialAvatarUrl} />
      <p className="text-sm font-bold text-stone-700 dark:text-stone-200">Profile picture</p>
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`flex items-center gap-4 rounded-xl outline-2 outline-offset-4 outline-dashed transition-colors ${stacked ? "md:flex-col md:items-stretch" : ""} ${isDragging ? "bg-amber-100/80 outline-amber-500 dark:bg-amber-900/35 dark:outline-amber-400" : "outline-transparent"}`}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt={`${displayName} avatar preview`}
            width={320}
            height={320}
            className={`h-20 w-20 shrink-0 rounded-xl object-cover ${stacked ? "md:aspect-square md:h-auto md:w-full" : ""}`}
          />
        ) : (
          <div className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[var(--wr-inset-bg)] text-stone-600 dark:text-stone-400 ${stacked ? "md:aspect-square md:h-auto md:w-full" : ""}`}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
        )}
        <div className="grid min-w-0 flex-1 gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={`wr-btn-ghost justify-self-start ${stacked ? "md:justify-self-stretch" : ""}`}
          >
            {previewUrl ? "Change picture" : "Choose a picture"}
          </button>
          <p className="truncate text-xs font-medium text-stone-600 dark:text-stone-400">
            {fileName ?? "Or drop one here, up to 8 MB."}
          </p>
          {form && fileName ? (
            <button
              type="submit"
              form={form}
              className={`wr-btn-primary justify-self-start ${stacked ? "md:justify-self-stretch" : ""}`}
            >
              Save picture
            </button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          name="avatarImage"
          form={form}
          type="file"
          accept={ACCEPTED_MIME_TYPES}
          aria-label="Profile picture file"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => syncFile(event.currentTarget.files?.[0])}
        />
      </div>
    </div>
  );
}
