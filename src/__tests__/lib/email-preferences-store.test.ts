import { describe, it, expect, vi, beforeEach } from "vitest";

const query = vi.fn();
vi.mock("@/lib/db", () => ({ getDbPool: () => ({ query }) }));

import { unsubscribeByToken } from "@/lib/email-preferences-store";

beforeEach(() => {
  query.mockReset();
});

describe("unsubscribeByToken", () => {
  it("returns true when a row was updated", async () => {
    query.mockResolvedValue({ rowCount: 1 });
    expect(await unsubscribeByToken("tok")).toBe(true);
    const [sql, params] = query.mock.calls[0]!;
    expect(params).toEqual(["tok"]);
    expect(sql).toMatch(/SET marketing_opt_in = false/);
    expect(sql).toMatch(/unsubscribe_token = \$1 AND marketing_opt_in = true/);
  });

  it("returns false when nothing matched (unknown or already-used token)", async () => {
    query.mockResolvedValue({ rowCount: 0 });
    expect(await unsubscribeByToken("tok")).toBe(false);
  });

  it("treats a null rowCount as no match", async () => {
    query.mockResolvedValue({ rowCount: null });
    expect(await unsubscribeByToken("tok")).toBe(false);
  });

  it("counts as unsubscribed once the subscriber list has been deleted", async () => {
    query.mockRejectedValue(Object.assign(new Error("no table"), { code: "42P01" }));
    expect(await unsubscribeByToken("tok")).toBe(true);
  });

  it("surfaces any other database error", async () => {
    query.mockRejectedValue(new Error("db down"));
    await expect(unsubscribeByToken("tok")).rejects.toThrow("db down");
  });

  it("second call with the same token is false (idempotent unsubscribe)", async () => {
    query.mockResolvedValueOnce({ rowCount: 1 }).mockResolvedValueOnce({ rowCount: 0 });
    expect(await unsubscribeByToken("tok")).toBe(true);
    expect(await unsubscribeByToken("tok")).toBe(false);
  });
});

describe("unsubscribeByToken: malformed tokens never reach the database", () => {
  it.each(["a\u0000b", "\u0000", "", "x".repeat(500), "a b", "é"])("%j is simply 'not found'", async (token) => {
    expect(await unsubscribeByToken(token)).toBe(false);
    expect(query).not.toHaveBeenCalled();
  });
});
