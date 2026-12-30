/** Automated accessibility scans (axe-core, WCAG 2.1 A/AA) of the pages people actually use. */
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../fixtures";
import { MOVIES, SERIES, query, seedSeries, seedSightings } from "../support/db";

async function scan(page: import("@playwright/test").Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return violations.map((v) => {
    const n = v.nodes[0]!;
    const d = (n.any[0]?.data ?? {}) as { fgColor?: string; bgColor?: string; contrastRatio?: number };
    const colors = d.contrastRatio ? ` [${d.fgColor} on ${d.bgColor} = ${d.contrastRatio}]` : "";
    return `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}× e.g. ${n.target.join(" ")})${colors}`;
  });
}

async function seed() {
  await seedSeries();
  await seedSightings(MOVIES.ratatouille, 4);
  await seedSightings(SERIES, 3, { kind: "series" });
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const [name, path] of [
      ["home", "/"],
      ["movie page", `/movies/${MOVIES.ratatouille.slug}`],
      ["show page", `/shows/${SERIES.slug}`],
      ["submit form", "/submit?for=tt7200001&title=Form%20Test%20Movie&year=2003"],
      ["login", "/login"],
      ["about", "/about"],
      ["guidelines", "/guidelines"],
      ["privacy", "/privacy"],
    ] as const) {
      test(`${name} has no WCAG A/AA violations`, async ({ page }) => {
        await seed();
        await page.goto(path, { waitUntil: "networkidle" });
        expect(await scan(page)).toEqual([]);
      });
    }

    test("moderation queue and edit modal have no WCAG A/AA violations", async ({ page, login }) => {
      await seed();
      await query(
        `insert into submissions (id, movie_title, movie_year, imdb_id, imdb_kind, timestamp_code, title, description, spoiler, approximate_rat_count, status, submitted_by)
         values ('p1','Ratatouille',2007,$1,'movie','10%','Pending one','Seen in the kitchen.',false,1,'pending','t')`,
        [MOVIES.ratatouille.imdbId],
      );
      await login();
      await page.goto("/moderation", { waitUntil: "networkidle" });
      expect(await scan(page)).toEqual([]);
      await page.goto("/moderation?edit=p1", { waitUntil: "networkidle" });
      expect(await scan(page)).toEqual([]);
    });
  });
}

test("the form is operable by keyboard alone (tab order reaches submit)", async ({ page }) => {
  await page.goto("/submit?for=tt7200001&title=Form%20Test%20Movie&year=2003");
  await page.getByLabel(/Name this moment/).focus();
  const reached: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? `${el.tagName.toLowerCase()}:${el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 30) ?? ""}` : "";
    });
    reached.push(label);
    if (/Submit for review/.test(label)) break;
  }
  expect(reached.some((l) => /Submit for review/.test(l)), `tab order: ${reached.join(" | ")}`).toBe(true);
});
