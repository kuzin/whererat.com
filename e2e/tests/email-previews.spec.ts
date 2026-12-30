import { test, expect, MODERATOR } from "../fixtures";
import { BASE_URL } from "../config";

// The suite runs a production build — exactly where these previews used to 404.
test.describe("email previews", () => {
  test("the owner can open them, with brand images served from this site", async ({ page, login }) => {
    await login();
    for (const slug of ["moderation", "submitter-receipt", "submitter-approved", "submitter-declined"]) {
      const response = await page.goto(`/email-preview/${slug}`);
      expect(response?.status(), slug).toBe(200);
      await expect(page.getByRole("img", { name: "WhereRat" })).toHaveAttribute("src", `${BASE_URL}/brand/email/wordmark.svg`);
    }
  });

  test("the owner-controls button opens them", async ({ page, login }) => {
    await login();
    await page.getByRole("link", { name: "Email previews" }).click();
    await expect(page).toHaveURL(/\/email-preview\/moderation$/);
    await expect(page.getByRole("heading", { name: "Remy on the windowsill" })).toBeVisible();
  });

  test("a moderator who is not the owner is turned away", async ({ page, login }) => {
    await login(MODERATOR);
    await expect(page.getByRole("link", { name: "Email previews" })).toHaveCount(0);
    await page.goto("/email-preview/moderation");
    await expect(page).toHaveURL(/\/moderation$/);
  });

  test("signed-out visitors are sent to log in", async ({ page }) => {
    await page.goto("/email-preview/moderation");
    await expect(page).toHaveURL(/\/login\?next=%2Femail-preview%2Fmoderation$/);
  });
});
