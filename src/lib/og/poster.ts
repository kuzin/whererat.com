import sharp from "sharp";
import { isOffline } from "@/lib/offline";
import { sanitizeRemoteImageUrl } from "@/lib/submission-input";

export const POSTER_WIDTH = 340;
export const POSTER_HEIGHT = 510;
const MAX_BYTES = 10 * 1024 * 1024;

/** The body, or undefined once it passes the limit: content-length can be missing or wrong. */
async function readCapped(res: Response): Promise<Buffer | undefined> {
  if (!res.body) return undefined;
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(value);
  }
}

/**
 * The poster as an inline JPEG for a share card, or undefined when there isn't a usable one
 * (a host we don't take images from, local or placeholder art, a slow or failing host, not an image). Re-encoding also covers
 * WebP/AVIF, which the card renderer can't read.
 */
export async function loadPoster(url: string): Promise<string | undefined> {
  const safeUrl = sanitizeRemoteImageUrl(url);
  if (isOffline() || !safeUrl || safeUrl.startsWith("https://placehold.co/")) return undefined;
  try {
    const res = await fetch(safeUrl, { signal: AbortSignal.timeout(4000), redirect: "error" });
    const body = res.ok ? await readCapped(res) : undefined;
    if (!body) return undefined;
    const jpeg = await sharp(body)
      .resize(POSTER_WIDTH * 2, POSTER_HEIGHT * 2, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return undefined;
  }
}
