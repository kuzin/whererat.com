import sharp from "sharp";
import { isOffline } from "@/lib/offline";

export const POSTER_WIDTH = 340;
export const POSTER_HEIGHT = 510;
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * The poster as an inline JPEG for a share card, or undefined when there isn't a usable one
 * (local or placeholder art, a slow or failing host, not an image). Re-encoding also covers
 * WebP/AVIF, which the card renderer can't read.
 */
export async function loadPoster(url: string): Promise<string | undefined> {
  if (isOffline() || !url.startsWith("https://") || url.startsWith("https://placehold.co/")) return undefined;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), redirect: "error" });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return undefined;
    const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(POSTER_WIDTH * 2, POSTER_HEIGHT * 2, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return undefined;
  }
}
