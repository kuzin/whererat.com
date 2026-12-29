import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadPoster } from "@/lib/og/poster";

const URL_OK = "https://m.media-amazon.com/images/poster.webp";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function stubFetch(impl: () => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("WHERERAT_OFFLINE", "");
  return fetchMock;
}

describe("loadPoster", () => {
  it("re-encodes a remote poster as an inline JPEG", async () => {
    const webp = await sharp({ create: { width: 20, height: 30, channels: 3, background: "#ea580c" } }).webp().toBuffer();
    stubFetch(async () => new Response(new Uint8Array(webp)));
    expect(await loadPoster(URL_OK)).toMatch(/^data:image\/jpeg;base64,/);
  });

  it.each(["/favicon.svg", "http://m.media-amazon.com/a.jpg", "https://placehold.co/600x900/png", "https://evil.example/a.jpg", "https://169.254.169.254/latest", "https://localhost/a.png"])(
    "never fetches %s",
    async (url) => {
      const fetchMock = stubFetch(async () => new Response(""));
      expect(await loadPoster(url)).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("stops reading once a body passes the size limit, whatever content-length says", async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1024 * 1024;
        controller.enqueue(new Uint8Array(1024 * 1024));
      },
    });
    stubFetch(async () => new Response(endless, { headers: { "content-length": "10" } }));
    expect(await loadPoster(URL_OK)).toBeUndefined();
    expect(sent).toBeLessThan(15 * 1024 * 1024);
  });

  it("falls back when the host fails, errors or sends something that isn't an image", async () => {
    stubFetch(async () => new Response("", { status: 404 }));
    expect(await loadPoster(URL_OK)).toBeUndefined();
    stubFetch(async () => Promise.reject(new Error("timeout")));
    expect(await loadPoster(URL_OK)).toBeUndefined();
    stubFetch(async () => new Response("<html>"));
    expect(await loadPoster(URL_OK)).toBeUndefined();
  });
});
