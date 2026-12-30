/** The shared modal: how it opens, traps the keyboard and closes, and the delete confirmation inside it. */
import { test, expect } from "../fixtures";
import { MOVIES, query, seedSightings } from "../support/db";

const PAGE = `/movies/${MOVIES.ratatouille.slug}`;
const EDIT = `${PAGE}?editSighting=queue-seed-sight-${MOVIES.ratatouille.imdbId}-1`;

test("Escape and Cancel close a modal, and Tab never leaves it", async ({ page, login }) => {
  await login();
  await page.goto(`${PAGE}?editMovie=1`, { waitUntil: "networkidle" });
  const modal = page.getByRole("dialog", { name: "Edit movie" });
  await expect(modal).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(modal.getByRole("button", { name: "Save movie info" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(modal.getByRole("link", { name: "Close" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`${PAGE}$`));

  await page.goto(`${PAGE}?editMovie=1`, { waitUntil: "networkidle" });
  await modal.getByRole("link", { name: "Cancel" }).click();
  await expect(modal).toHaveCount(0);
});

test("a delete confirmation closes on its own, then deletes when confirmed", async ({ page, login }) => {
  await seedSightings(MOVIES.ratatouille, 1);
  await login();
  await page.goto(EDIT, { waitUntil: "networkidle" });
  const modal = page.getByRole("dialog", { name: "Edit sighting" });
  const confirm = page.getByRole("alertdialog", { name: "Delete this sighting?" });

  await modal.getByRole("button", { name: "Delete sighting" }).click();
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(modal).toBeVisible();
  await expect(modal.getByRole("button", { name: "Delete sighting" })).toBeFocused();

  await modal.getByRole("button", { name: "Delete sighting" }).click();
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/toast=/);
  await expect(page.getByRole("heading", { name: "Sighting number 1" })).toHaveCount(0);
  expect(await query("select id from movies where slug = $1", [MOVIES.ratatouille.slug])).toHaveLength(1);
});
