import { rm, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { test, expect } from "../fixtures";
import { MOVIES, query } from "../support/db";
import { PNG_1x1, PREFILL, fillSubmitForm, submitForm } from "../support/submit";

test.describe("submitting a sighting", () => {
  test("a visitor can submit and the moderator then sees it in the queue", async ({ page, login }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page, { moment: "A rat on the shelf", description: "A rat sprints across the top shelf.", email: "visitor@example.com" });
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);

    const [row] = await query<Record<string, unknown>>(`select * from submissions`);
    expect(row).toMatchObject({
      movie_title: "Form Test Movie",
      imdb_id: "tt7200001",
      movie_year: 2003,
      title: "A rat on the shelf",
      status: "pending",
      submitted_by: "E2E Visitor",
      submitter_email: "visitor@example.com",
    });

    await login();
    await expect(page.locator("article", { hasText: "A rat on the shelf" })).toBeVisible();
  });

  test("required fields are checked in the browser and nothing is sent", async ({ page }) => {
    await page.goto(PREFILL);
    await submitForm(page);
    await expect(page.getByText("Give this moment a name.").first()).toBeVisible();
    await expect(page.getByText("Describe what you saw.").first()).toBeVisible();
    await expect(page.getByText("Add your name so we can credit you.").first()).toBeVisible();
    await expect(page).not.toHaveURL(/status=/);
    expect(await query(`select 1 from submissions`)).toHaveLength(0);
  });

  test("the time has to be chosen; nothing is assumed", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.reload();
    await submitForm(page);
    await expect(page.getByText("Set roughly when it happens.").first()).toBeVisible();
    const slider = page.getByRole("slider", { name: /^When in the/ });
    await slider.press("Home"); // the very start is a real answer
    await expect(page.locator('input[name="timestamp"]')).toHaveValue("0");
    await slider.press("ArrowRight");
    await expect(page.getByText("Set roughly when it happens.")).toHaveCount(0);
  });

  test("choosing Other asks which rodent before sending", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.getByRole("radio", { name: "Other" }).check({ force: true });
    await submitForm(page);
    await expect(page.locator("#error-otherRodentLabel")).toBeVisible();
    await page.getByLabel("Which rodent?").fill("capybara");
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);
  });

  test("when sending fails everything typed is kept, and trying again works", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page, { moment: "Kept title", description: "Kept words", when: "73" });
    await page.locator('input[type="file"]').setInputFiles({ name: "rat.png", mimeType: "image/png", buffer: PNG_1x1 });
    await page.route("**/submit**", (route) => (route.request().method() === "POST" ? route.abort() : route.fallback()));
    await submitForm(page);
    await expect(page.getByText("We couldn’t send your sighting")).toBeVisible();
    await expect(page.getByLabel(/Name this moment/)).toHaveValue("Kept title");
    await page.unroute("**/submit**");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page).toHaveURL(/status=queued/);
    const [row] = await query<Record<string, unknown>>(`select * from submissions`);
    expect(row).toMatchObject({ title: "Kept title", description: "Kept words", timestamp_code: "73%" });
    const [image] = await query<{ image_url: string }>(`select image_url from submission_images`);
    await rm(path.join(process.cwd(), "public", image!.image_url), { force: true });
  });

  test("the confirmation stays on screen and offers another from the same title", async ({ page }) => {
    await page.goto(`/submit?for=${MOVIES.ratatouille.imdbId}`);
    await fillSubmitForm(page);
    await submitForm(page);
    await expect(page.getByRole("heading", { name: "Sighting sent" })).toBeVisible();
    await expect(page.getByText("A rat on the shelf")).toBeVisible();
    await expect(page.getByText(/ in · 1 rat$/)).toBeVisible();
    await page.reload();
    await expect(page.getByText("A rat on the shelf")).toBeVisible();
    await expect(page.getByLabel(/Name this moment/)).toHaveCount(0);
    await page.getByRole("link", { name: "Another from this title" }).click();
    await expect(page.getByLabel(/Name this moment/)).toHaveValue("");
    await expect(page.locator('input[name="imdbId"]')).toHaveValue(MOVIES.ratatouille.imdbId);
  });

  test("a huge photo is shrunk to fit; a file that isn't an image is named", async ({ page }) => {
    const photo = await sharp({ create: { width: 3600, height: 2700, channels: 3, background: "#777", noise: { type: "gaussian", mean: 128, sigma: 40 } } })
      .jpeg({ quality: 95 })
      .toBuffer();
    expect(photo.length).toBeGreaterThan(4_500_000); // over Vercel's request limit
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.locator('input[type="file"]').setInputFiles([
      { name: "phone.jpg", mimeType: "image/jpeg", buffer: photo },
      { name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") },
    ]);
    await expect(page.getByText("“notes.pdf” isn’t a JPEG, PNG, WebP or GIF.")).toBeVisible();
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);
    const images = await query<{ image_url: string }>(`select image_url from submission_images`);
    expect(images).toHaveLength(1);
    const saved = path.join(process.cwd(), "public", images[0]!.image_url);
    expect((await stat(saved)).size).toBeLessThan(4_000_000);
    await rm(saved, { force: true });
  });

  test("a malformed email address is rejected inline", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page, { email: "not-an-email" });
    await submitForm(page);
    await expect(page.getByText("That email address doesn’t look right. Fix it or leave it blank.").first()).toBeVisible();
    expect(await query(`select 1 from submissions`)).toHaveLength(0);
  });

  test("without a selected movie it asks you to pick one", async ({ page }) => {
    await page.goto("/submit");
    await fillSubmitForm(page);
    await submitForm(page);
    await expect(page.getByText(/pick it from the list/).first()).toBeVisible();
    expect(await query(`select 1 from submissions`)).toHaveLength(0);
  });

  test("an attached image is stored; an HTML file renamed .png is rejected but the sighting still saves", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.locator('input[type="file"]').setInputFiles([
      { name: "rat.png", mimeType: "image/png", buffer: PNG_1x1 },
      { name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") },
    ]);
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);

    const images = await query<{ image_url: string }>(`select image_url from submission_images`);
    expect(images).toHaveLength(1);
    expect(images[0]!.image_url).toMatch(/^\/uploads\/sightings\/[0-9a-f-]{36}\.png$/);
    await rm(path.join(process.cwd(), "public", images[0]!.image_url), { force: true });
  });
});

test.describe("hostile input", () => {
  test("tampered hidden fields are sanitized on the server", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.evaluate(() => {
      const form = [...document.forms].find((f) => f.querySelector("[name=sightingTitle]"))!;
      const set = (n: string, v: string) => ((form.elements.namedItem(n) as HTMLInputElement).value = v);
      set("movieYear", "3000"); // outside the DB's 1801–2999 check
      set("moviePosterUrl", "https://evil.example/tracker.png");
      set("sightingTitle", "Tamper\u0000 title");
      const rodent = (form.elements.namedItem("rodentTypes") as RadioNodeList)[0] as HTMLInputElement;
      rodent.value = "dragon";
      rodent.checked = true;
    });
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);

    const [row] = await query<Record<string, unknown>>(`select * from submissions`);
    expect(row!.movie_year).toBeNull();
    expect(row!.movie_poster_url).toBeNull();
    expect(row!.title).toBe("Tamper title");
    expect(row!.rodent_types).toEqual(["rat"]);
  });

  test("hostile markdown can't run script or load an external tracker, in the preview or once published", async ({ page, login }) => {
    const hostile = [
      "![tracker](http://evil.example/p.png)",
      "<script>window.__pwned = 1</script>",
      "<img src=x onerror=\"window.__pwned = 2\">",
      "[click](javascript:window.__pwned=3)",
    ].join("\n\n");

    // 1. live preview on the form
    await page.goto(PREFILL);
    await fillSubmitForm(page, { description: hostile });
    await page.getByRole("button", { name: "Preview" }).click();
    await expect(page.locator('img[src*="evil.example"]')).toHaveCount(0);
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();

    // 2. submit, approve, and view the public page
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);
    await login();
    await page.locator("article", { hasText: "A rat on the shelf" }).getByRole("button", { name: "Approve" }).click();
    await expect(page).toHaveURL(/toast=moderation-approved/);

    const requests: string[] = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.goto("/movies/form-test-movie-2003");
    await expect(page.getByText("A rat on the shelf").first()).toBeVisible();
    await expect(page.locator('img[src*="evil.example"]')).toHaveCount(0);
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
    expect(requests.filter((u) => u.includes("evil.example"))).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  });

  test("an enormous description is capped rather than stored whole", async ({ page }) => {
    await page.goto(PREFILL);
    await fillSubmitForm(page);
    await page.getByPlaceholder("Describe exactly where the rat appears").fill("x".repeat(200_000));
    await submitForm(page);
    await expect(page).toHaveURL(/status=queued/);
    const [row] = await query<{ len: number }>(`select length(description) as len from submissions`);
    expect(row!.len).toBeLessThanOrEqual(10_000);
  });
});

test.describe("rate limiting", () => {
  test("the 6th submission from one address in an hour is refused", async ({ page }) => {
    for (let i = 1; i <= 5; i++) {
      await page.goto(`/submit?for=tt721000${i}&title=Limit%20Movie%20${i}&year=2003`);
      await fillSubmitForm(page, { moment: `Rate test ${i}` });
      await submitForm(page);
      await expect(page).toHaveURL(/status=queued/);
    }
    await page.goto("/submit?for=tt7210009&title=Limit%20Movie%206&year=2003");
    await fillSubmitForm(page, { moment: "Rate test 6" });
    await submitForm(page);
    await expect(page.getByText("You can send five sightings an hour.")).toBeVisible();
    await expect(page.getByLabel(/Name this moment/)).toHaveValue("Rate test 6");
    expect(await query(`select 1 from submissions`)).toHaveLength(5);
    const [bucket] = await query<{ count: number }>(`select count from rate_limits where key like 'submit:%'`);
    expect(bucket!.count).toBe(6);
  });
});

test.describe("what the catalog link pre-selects", () => {
  test("a movie page's 'Submit a Sighting' link opens the form with that movie chosen", async ({ page }) => {
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await page.getByRole("link", { name: "Submit a Sighting" }).first().click();
    await expect(page).toHaveURL(/\/submit\?for=tt0382932/);
    await expect(page.getByText("Ratatouille").first()).toBeVisible();
  });
});
