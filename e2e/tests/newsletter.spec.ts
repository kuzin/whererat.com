import { test, expect } from "../fixtures";
import { query } from "../support/db";

// The newsletter is retired and the schema no longer has a subscriber list, but e-mails
// already sent carry these links.
test.describe("unsubscribing", () => {
  test("links in old e-mails confirm the address is off the list once it's deleted", async ({ page }) => {
    for (const url of ["/api/unsubscribe?token=unsub-token-1", "/unsubscribed?token=unsub-token-1"]) {
      await page.goto(url);
      await expect(page).toHaveURL(/\/unsubscribed\?status=ok/);
      await expect(page.getByRole("heading", { name: "You're unsubscribed" })).toBeVisible();
    }
  });

  test("while the list still exists, both link styles opt the address out", async ({ page }) => {
    await query(`create table email_preferences (email text primary key, marketing_opt_in boolean not null, unsubscribe_token text not null unique, updated_at timestamptz)`);
    try {
      await query(`insert into email_preferences values ('a@example.com', true, 'tok-a'), ('b@example.com', true, 'tok-b'), ('stay@example.com', true, 'tok-c')`);
      for (const url of ["/api/unsubscribe?token=tok-a", "/unsubscribed?token=tok-b"]) {
        await page.goto(url);
        await expect(page).toHaveURL(/\/unsubscribed\?status=ok/);
      }
      await page.goto("/api/unsubscribe?token=nope");
      await expect(page).toHaveURL(/status=invalid/);
      expect(await query(`select email from email_preferences where marketing_opt_in`)).toEqual([{ email: "stay@example.com" }]);
    } finally {
      await query(`drop table email_preferences`);
    }
  });

  test("a missing token is a friendly no-op", async ({ page }) => {
    await page.goto("/api/unsubscribe");
    await expect(page).toHaveURL(/\/unsubscribed\?status=invalid/);
    await expect(page.getByRole("heading", { name: "Link not recognised" })).toBeVisible();
  });
});
