import { test, expect } from "../fixtures";

test.describe("health and version", () => {
  test("health/db reports ok", async ({ request }) => {
    const res = await request.get("/api/health/db");
    expect(res.status()).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });

  test("version reports the site version", async ({ request }) => {
    const body = await (await request.get("/api/version")).json();
    expect(body.web).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

test.describe("scheduled job endpoint", () => {
  test("requires the cron secret", async ({ request }) => {
    for (const headers of [{} as Record<string, string>, { authorization: "Bearer wrong" }, { authorization: "Bearer " }, { authorization: "e2e-cron-secret" }]) {
      const res = await request.get("/api/cron/imdb-resync", { headers });
      expect([401, 403]).toContain(res.status());
    }
  });
});

test.describe("uploads endpoint", () => {
  test("rejects anonymous uploads", async ({ request }) => {
    const res = await request.post("/api/uploads/sighting-images", {
      multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } },
    });
    expect(res.status()).toBe(401);
  });
});
