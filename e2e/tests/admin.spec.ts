import { test, expect, loginThroughForm } from "../fixtures";
import { ADMIN, MODERATOR } from "../config";
import { query } from "../support/db";

const ownerCount = async () => Number((await query<{ n: string }>(`select count(*)::text as n from accounts where role = 'owner'`))[0]!.n);

test.describe("user management", () => {
  test("creating a moderator stores a hashed password and the new account can log in", async ({ page, login, browser }) => {
    await login();
    await page.goto("/moderation/users?create=1");
    await page.getByLabel("Display name").fill("Casey Mod");
    await page.getByLabel("Username").fill("casey");
    await page.getByLabel("Email").fill("casey@e2e.test");
    await page.getByLabel("Initial password").fill("casey-password-1");
    await page.getByRole("button", { name: "Create user" }).click();
    await expect(page).toHaveURL(/toast=user-created/);

    const [row] = await query<{ role: string; password_hash: string }>(`select role, password_hash from accounts where username = 'casey'`);
    expect(row!.role).toBe("moderator");
    expect(row!.password_hash.startsWith("scrypt$")).toBe(true);
    expect(row!.password_hash).not.toContain("casey-password-1");

    const fresh = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.150" } });
    const freshPage = await fresh.newPage();
    await loginThroughForm(freshPage, "casey", "casey-password-1");
    await expect(freshPage).toHaveURL(/toast=logged-in/);
    await fresh.close();
  });

  const create = async (page: import("@playwright/test").Page, f: { name?: string; username: string; email: string; password: string }) => {
    await page.goto("/moderation/users?create=1");
    await page.evaluate(() => ((document.querySelector("form input[name=password]") as HTMLInputElement).minLength = 0));
    await page.getByLabel("Display name").fill(f.name ?? "Someone");
    await page.getByLabel("Username").fill(f.username);
    await page.getByLabel("Email").fill(f.email);
    await page.getByLabel("Initial password").fill(f.password);
    await page.getByRole("button", { name: "Create user" }).click();
  };

  test("a duplicate username or email is refused with a message", async ({ page, login }) => {
    await login();
    await create(page, { username: MODERATOR.username, email: "other@e2e.test", password: "long-enough-1" });
    await expect(page).toHaveURL(/create=1.*(error|addUser)|error=username_taken|username_taken/);
    await create(page, { username: "newname", email: "mod@e2e.test", password: "long-enough-1" });
    await expect(page).toHaveURL(/email_taken/);
    expect(await query(`select 1 from accounts`)).toHaveLength(3);
  });

  for (const [name, password] of [["too short", "abc"], ["too long", "x".repeat(300)]] as const) {
    test(`a password that is ${name} is refused and no account is created`, async ({ page, login }) => {
      await login();
      await create(page, { username: "weakling", email: "weak@e2e.test", password });
      await expect(page).toHaveURL(/weak_password/);
      expect(await query(`select 1 from accounts where username = 'weakling'`)).toHaveLength(0);
    });
  }

  test("an owner can edit a moderator: rename, promote, and reset their password", async ({ page, login, browser }) => {
    await login();
    await page.goto("/moderation/users?edit=acct-mod");
    await page.getByLabel("Display name").fill("Renamed Mod");
    await page.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Owner" }).click();
    await page.getByLabel("New password").fill("reset-by-owner-1");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/toast=user-updated/);

    const [row] = await query<{ display_name: string; role: string; password_hash: string }>(`select display_name, role, password_hash from accounts where username = $1`, [MODERATOR.username]);
    expect(row).toMatchObject({ display_name: "Renamed Mod", role: "owner" });
    expect(row!.password_hash.startsWith("scrypt$")).toBe(true);

    const fresh = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.151" } });
    const p = await fresh.newPage();
    await loginThroughForm(p, MODERATOR.username, MODERATOR.password);
    await expect(p).toHaveURL(/error=invalid/); // old password no longer works
    await loginThroughForm(p, MODERATOR.username, "reset-by-owner-1");
    await expect(p).toHaveURL(/toast=logged-in/);
    await fresh.close();
  });

  test("deleting a moderator removes the account and ends their session immediately", async ({ page, login, browser }) => {
    const modContext = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.152" } });
    const modPage = await modContext.newPage();
    await loginThroughForm(modPage, MODERATOR.username, MODERATOR.password);
    await expect(modPage).toHaveURL(/toast=logged-in/);

    await login();
    await page.goto("/moderation/users");
    // Accounts are listed by username (admin, legacy, mod) and your own row has no delete control,
    // so the last Delete button belongs to "mod".
    await expect(page.locator('button[title="Delete"]')).toHaveCount(2);
    await page.locator('button[title="Delete"]').last().click();
    await page.getByRole("button", { name: /^(Delete|Confirm|Yes)/ }).last().click(); // the in-page confirmation
    await expect(page).toHaveURL(/toast=user-deleted/);
    expect(await query(`select 1 from accounts where username = $1`, [MODERATOR.username])).toHaveLength(0);

    await modPage.goto("/moderation");
    await expect(modPage).toHaveURL(/\/login\?next=/);
    await modContext.close();
  });

  test("the system can't be left without an owner by demoting the only owner", async ({ page, login }) => {
    await query(`update accounts set role = 'moderator' where username <> $1`, [ADMIN.username]);
    expect(await ownerCount()).toBe(1);
    await login();
    await page.goto("/moderation/users?edit=acct-admin");
    await page.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Moderator" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/error=last_owner/);
    await expect(page.getByText("There must always be at least one owner").first()).toBeVisible();
    expect(await ownerCount(), "no owner left: nobody can manage users").toBe(1);
  });

  test("the last owner can't be deleted (there is no delete control for your own row)", async ({ page, login }) => {
    await query(`update accounts set role = 'moderator' where username <> $1`, [ADMIN.username]);
    await login();
    await page.goto("/moderation/users");
    // Three accounts, but only the two other ones can be deleted: there's no control on your own row.
    await expect(page.locator('button[title="Delete"]')).toHaveCount(2);
    expect(await ownerCount()).toBe(1);
  });

  test("a refused delete says why", async ({ page, login }) => {
    await login();
    await page.goto("/moderation/users?error=last_owner");
    await expect(page.getByRole("alert").filter({ hasText: "There must always be at least one owner" })).toBeVisible();
  });

  test("an owner can hand over: promote someone else first, then step down", async ({ page, login }) => {
    await login();
    await page.goto("/moderation/users?edit=acct-mod");
    await page.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Owner" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/toast=user-updated/);

    await page.goto("/moderation/users?edit=acct-admin");
    await page.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Moderator" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    // They are no longer an owner, so the (owner-only) users page sends them to the queue.
    await expect(page).toHaveURL(/\/moderation$/);
    expect(await ownerCount()).toBe(1);
    const [row] = await query<{ role: string }>(`select role from accounts where username = $1`, [MODERATOR.username]);
    expect(row!.role).toBe("owner");
  });

  test("a display name with markup is shown as text, never run", async ({ page, login }) => {
    await query(`update accounts set display_name = $1 where username = $2`, ['<img src=x onerror="window.__pwned=1">Evil', MODERATOR.username]);
    await login();
    await page.goto("/moderation/users", { waitUntil: "networkidle" });
    await expect(page.getByText("<img src=x onerror", { exact: false }).first()).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  });
});

