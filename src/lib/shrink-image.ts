/**
 * Browser-side: makes photos small enough to send. Vercel refuses a request body over
 * 4.5 MB before our code runs, and a single phone photo can be bigger than that.
 */

/** Most that all of a form's images may add up to, leaving room for the other fields. */
export const MAX_IMAGE_PAYLOAD_BYTES = 4_000_000;

/** Files this small are sent untouched; five of them still fit in one request. */
const KEEP_AS_IS_BYTES = 700_000;
/** Longest edge to try, then a smaller one if the picture is still heavy. */
const ATTEMPTS = [
  { edge: 1920, quality: 0.82 },
  { edge: 1440, quality: 0.72 },
];

async function redraw(bitmap: ImageBitmap, edge: number, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency; without this, clear areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** Returns the file itself when it is small, animated (GIF) or can't be read. */
export async function shrinkImage(file: File): Promise<File> {
  if (file.size <= KEEP_AS_IS_BYTES || file.type === "image/gif") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  let best = file;
  for (const { edge, quality } of ATTEMPTS) {
    const blob = await redraw(bitmap, edge, quality);
    if (blob && blob.size < best.size) {
      best = new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
    }
    if (best.size <= KEEP_AS_IS_BYTES) break;
  }
  bitmap.close();
  return best;
}
