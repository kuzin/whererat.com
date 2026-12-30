import { test, expect } from "../fixtures";
import { MOVIES, query, seedSightings, seedSubmission } from "../support/db";

test.describe("browsing the catalog", () => {
  test("the home page lists every movie", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(MOVIES.ratatouille.title).first()).toBeVisible();
    await expect(page.getByText(MOVIES.downton.title).first()).toBeVisible();
  });

  test("searching narrows the list and an empty search says so", async ({ page }) => {
    await page.goto("/?q=Ratatouille");
    await expect(page.getByText(MOVIES.ratatouille.title).first()).toBeVisible();
    await expect(page.getByText(MOVIES.downton.title)).toHaveCount(0);

    await page.goto("/?q=zzzz-no-such-movie");
    await expect(page.getByText(MOVIES.ratatouille.title)).toHaveCount(0);
    await expect(page.getByText(MOVIES.downton.title)).toHaveCount(0);
  });

  test("a search can't be turned into a wildcard that matches everything", async ({ page }) => {
    await page.goto("/?q=%25");
    await expect(page.getByText(MOVIES.ratatouille.title)).toHaveCount(0);
    await expect(page.getByText(MOVIES.downton.title)).toHaveCount(0);
  });

  test("the rodent filter uses published sightings (it used to match nothing)", async ({ page }) => {
    await seedSubmission({ id: "sub-mouse", movieTitle: "Ratatouille", imdbId: MOVIES.ratatouille.imdbId, title: "A mouse", status: "approved" });
    await query(`update submissions set rodent_types = '{mouse}' where id = 'sub-mouse'`);

    await page.goto("/?rodent=mouse");
    await expect(page.getByText(MOVIES.ratatouille.title).first()).toBeVisible();
    await expect(page.getByText(MOVIES.downton.title)).toHaveCount(0);

    await page.goto("/?rodent=squirrel");
    await expect(page.getByText(MOVIES.ratatouille.title)).toHaveCount(0);
    await expect(page.getByText(/in this hole/)).toBeVisible();
  });

  test("the filter dropdowns work by mouse and keyboard, and chips clear them", async ({ page }) => {
    await page.goto("/");
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await expect(sort).toHaveText(/Latest added/);
    await sort.click();
    await page.getByRole("option", { name: "Most sightings" }).click();
    await expect(page).toHaveURL(/sort=total-sightings/);
    await expect(sort).toHaveText(/Most sightings/);

    // Escape closes without choosing; typing a name and Enter chooses.
    const genre = page.getByRole("combobox", { name: "Genre" });
    await genre.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("listbox", { name: "Genre" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/genre=/);

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).not.toHaveURL(/genre=/);
    await expect(page).toHaveURL(/sort=total-sightings/);
  });

  test("the phone menu opens, closes with Escape or an outside tap, and navigates", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    const panel = page.locator("#wr-mobile-nav");
    await button.click();
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await page.mouse.click(4, 700);
    await expect(panel).toHaveCount(0);
    await button.click();
    await panel.getByRole("link", { name: "Browse" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(panel).toHaveCount(0);
  });

  test("the submit form finds a movie, picks it and lets you change it", async ({ page }) => {
    await page.goto("/submit");
    const search = page.getByRole("textbox", { name: /Movie or show/ });
    await search.fill("ratatouille");
    await page.getByRole("button", { name: /^Select (movie|show) Ratatouille/ }).click();
    await expect(page.locator('input[name="imdbId"]')).toHaveValue(MOVIES.ratatouille.imdbId);
    await page.getByRole("button", { name: "Change" }).click();
    await expect(search).toBeFocused();
    await search.fill("zzzz");
    await expect(page.getByText(/No matches for/)).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
  });

  test("a failed movie search says so and can be retried", async ({ page }) => {
    await page.route("**/api/movies/search**", (route) => route.abort(), { times: 1 });
    await page.goto("/submit");
    await page.getByRole("textbox", { name: /Movie or show/ }).fill("ratatouille");
    await expect(page.getByText("Search isn’t working right now")).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("button", { name: /^Select (movie|show) Ratatouille/ })).toBeVisible();
  });

  test("an error on the submit form goes away once its field is filled in", async ({ page }) => {
    await page.goto("/submit");
    await page.getByRole("button", { name: "Submit for review" }).click();
    const error = page.locator("#error-sightingTitle");
    await expect(error).toBeVisible();
    await page.locator('input[name="sightingTitle"]').fill("Rat on the shelf");
    await expect(error).toHaveCount(0);
    await expect(page.locator("#error-submitterName")).toBeVisible();
  });

  test("the rat count can be retyped and stops at the most the site stores", async ({ page }) => {
    await page.goto("/submit");
    const count = page.locator('input[name="approximateRatCount"]');
    await count.fill("");
    await count.pressSequentially("12");
    await expect(count).toHaveValue("12");
    await count.fill("101014");
    await expect(count).toHaveValue("9999");
  });

  test("a pending (unreviewed) sighting is never public", async ({ page }) => {
    await seedSubmission({ id: "sub-secret", movieTitle: "Ratatouille", imdbId: MOVIES.ratatouille.imdbId, title: "Not yet reviewed" });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await expect(page.getByText("Not yet reviewed")).toHaveCount(0);
  });
});

test.describe("movie pages", () => {
  test("show the title and approved sightings", async ({ page }) => {
    await seedSubmission({ id: "sub-pub", movieTitle: "Ratatouille", imdbId: MOVIES.ratatouille.imdbId, title: "Remy in the kitchen", description: "Remy darts past the stove.", status: "approved" });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await expect(page).toHaveTitle(/Ratatouille/);
    await expect(page.getByText("Remy in the kitchen").first()).toBeVisible();
  });

  test("spoilers stay out of the page until revealed, one at a time or all together", async ({ page }) => {
    await seedSightings(MOVIES.ratatouille, 2, { spoiler: true });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    const title = page.getByRole("heading", { name: /Sighting number/ });
    const all = page.getByRole("switch", { name: /Show spoilers/ });
    await expect(page.getByRole("heading", { name: "Spoiler hidden" })).toHaveCount(2);
    await expect(title).toHaveCount(0);

    await page.getByRole("button", { name: /Show the spoiler/ }).first().click();
    await expect(title).toHaveCount(1);
    await all.click();
    await expect(title).toHaveCount(2);
    await all.click();
    await expect(title).toHaveCount(0);
  });

  test("the tabs switch panels by mouse and arrow keys, and on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await page.getByRole("tab", { name: "Related" }).click();
    await expect(page).toHaveURL(/tab=ratlated/);
    await expect(page.getByRole("tabpanel", { name: "Related" })).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Media" })).toBeFocused();
    await expect(page.getByRole("tabpanel", { name: "Media" })).toBeVisible();
  });

  test("a moderator writes the rat facts, and their tab comes and goes with them", async ({ page, login }) => {
    const path = `/movies/${MOVIES.ratatouille.slug}`;
    await login();
    const saveFacts = async (facts: string) => {
      await page.goto(`${path}?editMovie=1`);
      await page.getByRole("textbox", { name: /facts/ }).fill(facts);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page).toHaveURL(/toast=movie-saved/);
      await page.goto(path);
    };
    await saveFacts("Remy is blue.\n\nHe has 1.1 million hairs.");
    await page.getByRole("tab", { name: "Rat facts" }).click();
    await expect(page.getByRole("tabpanel", { name: "Rat facts" })).toContainText("He has 1.1 million hairs.");
    // No reviews are stored for it, so there is no empty tab.
    await expect(page.getByRole("tab", { name: "Reviews" })).toHaveCount(0);

    await saveFacts("");
    await expect(page.getByRole("tab", { name: "Rat facts" })).toHaveCount(0);
  });

  test("a moderator hides a review, and visitors no longer see it", async ({ page, login }) => {
    const { slug } = MOVIES.ratatouille;
    const review = (id: string, author: string) => ({
      id, author, summary: "", text: `${author} has a lot to say about the kitchen.`, rating: 8, date: "2020-01-02", mentionsRat: false,
    });
    await query(`update movies set metadata = metadata || $2::jsonb where slug = $1`, [
      slug,
      JSON.stringify({ imdbReviews: [review("r1", "Anton"), review("r2", "Linguini")], syncSnapshot: { Type: "series" } }),
    ]);

    // The old address moves to /shows and keeps the chosen tab.
    await page.goto(`/movies/${slug}?tab=rat-views`);
    await expect(page).toHaveURL(`/shows/${slug}?tab=rat-views`);
    const reviews = page.getByRole("tabpanel", { name: "Reviews" });
    await expect(reviews.getByRole("article")).toHaveCount(2);
    await expect(reviews.getByRole("button", { name: /^Hide/ })).toHaveCount(0);

    await login();
    await page.goto(`/shows/${slug}?tab=rat-views`);
    await reviews.getByRole("button", { name: "Hide the review by Anton" }).click();
    await expect(reviews.getByRole("article")).toHaveCount(1);
    await expect(reviews).toContainText("1 review hidden by moderators");
    await expect(page.getByText("Review hidden", { exact: true })).toBeVisible();

    await page.context().clearCookies();
    await page.goto(`/shows/${slug}?tab=rat-views`);
    await expect(reviews.getByRole("article")).toHaveCount(1);
    await expect(reviews).not.toContainText("Anton");
  });

  test("an unknown movie is a 404", async ({ page }) => {
    const response = await page.goto("/movies/this-movie-does-not-exist");
    expect(response?.status()).toBe(404);
  });

  test("a soft-deleted movie is gone from the catalog and returns 404", async ({ page }) => {
    await query(`update movies set is_deleted = true where slug = $1`, [MOVIES.downton.slug]);
    const response = await page.goto(`/movies/${MOVIES.downton.slug}`);
    expect(response?.status()).toBe(404);
    await page.goto("/");
    await expect(page.getByText(MOVIES.downton.title)).toHaveCount(0);
  });

  test("only moderators see the edit controls", async ({ page, login }) => {
    await seedSubmission({ id: "sub-edit", movieTitle: "Ratatouille", imdbId: MOVIES.ratatouille.imdbId, title: "Editable sighting", status: "approved" });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await expect(page.getByRole("link", { name: "Edit sighting" })).toHaveCount(0);

    await login();
    await page.goto(`/movies/${MOVIES.ratatouille.slug}`);
    await expect(page.getByRole("link", { name: "Edit sighting" }).first()).toBeVisible();
  });

  test("the edit form on a movie page is not reachable without a session", async ({ page }) => {
    await seedSubmission({ id: "sub-edit2", movieTitle: "Ratatouille", imdbId: MOVIES.ratatouille.imdbId, title: "Locked sighting", status: "approved" });
    await page.goto(`/movies/${MOVIES.ratatouille.slug}?editSighting=queue-sub-edit2`);
    await expect(page.getByRole("button", { name: "Save sighting" })).toHaveCount(0);
  });
});

test.describe("site pages", () => {
  for (const path of ["/about", "/guidelines", "/privacy", "/submit", "/login"]) {
    test(`${path} renders`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading").first()).toBeVisible();
    });
  }

  test("old links to news posts land on the homepage", async ({ page }) => {
    const response = await page.goto("/news?post=news-1");
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("the sitemap lists movies, including ones added after the build", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain(MOVIES.ratatouille.slug);
    expect(xml).toContain(MOVIES.downton.slug);
  });

  test("pages point search engines and link previews at themselves", async ({ page, request }) => {
    const attr = (selector: string, name: string) => page.locator(selector).first().getAttribute(name);
    const path = `/movies/${MOVIES.ratatouille.slug}`;
    for (const url of [path, "/about", "/login"]) {
      await page.goto(url);
      expect(new URL((await attr('link[rel="canonical"]', "href"))!).pathname).toBe(url);
      expect(new URL((await attr('meta[property="og:url"]', "content"))!).pathname).toBe(url);
    }

    await page.goto(path);
    const image = new URL((await attr('meta[property="og:image"]', "content"))!);
    expect(image.pathname).toContain(`${path}/opengraph-image`);
    for (const url of [image.pathname, "/opengraph-image", "/apple-icon.png", "/brand/icon-512.png"]) {
      const res = await request.get(url);
      expect(res.status(), url).toBe(200);
      expect(res.headers()["content-type"], url).toContain("image/png");
    }
    expect((await request.get("/movies/nope/opengraph-image")).status()).toBe(404);
  });

  test("light and dark follow the device setting, with no switch", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/(^| )dark( |$)/);
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).not.toHaveClass(/(^| )dark( |$)/);
    await expect(page.getByRole("button", { name: /switch to (light|dark) mode/i })).toHaveCount(0);
  });

  test("unknown routes show the not-found page", async ({ page }) => {
    const response = await page.goto("/definitely/not/a/page");
    expect(response?.status()).toBe(404);
  });
});
