/**
 * /email-preview/* route handlers: owner only (they used to 404 in production), with links and brand images on
 * the serving host instead of a hard-coded localhost.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => {
  class RedirectSignal extends Error {
    constructor(public url: string) {
      super(`NEXT_REDIRECT:${url}`);
    }
  }
  return {
    RedirectSignal,
    session: null as null | { id: string; name: string; role: "owner" | "moderator" },
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "signed" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new h.RedirectSignal(url);
  },
}));
vi.mock("@/lib/auth", () => ({ MODERATOR_SESSION_COOKIE: "whererat_moderator" }));
vi.mock("@/lib/moderator-session", () => ({ verifyModeratorSession: vi.fn(async () => h.session) }));

import { GET as moderation } from "@/app/email-preview/moderation/route";
import { GET as receipt } from "@/app/email-preview/submitter-receipt/route";
import { GET as approved } from "@/app/email-preview/submitter-approved/route";
import { GET as declined } from "@/app/email-preview/submitter-declined/route";

const ORIGIN = "https://whererat.example";
const ROUTES = [
  ["moderation", moderation],
  ["submitter-receipt", receipt],
  ["submitter-approved", approved],
  ["submitter-declined", declined],
] as const;

async function call(handler: (request: Request) => Promise<Response>, path: string) {
  try {
    return { response: await handler(new Request(`${ORIGIN}${path}`)) };
  } catch (e) {
    if (e instanceof h.RedirectSignal) return { redirect: e.url };
    throw e;
  }
}

beforeEach(() => {
  h.session = { id: "acct-admin", name: "Admin", role: "owner" };
});

describe.each(ROUTES)("/email-preview/%s", (slug, handler) => {
  const path = `/email-preview/${slug}`;

  it("sends a signed-out visitor to log in, coming back here", async () => {
    h.session = null;
    expect(await call(handler, path)).toEqual({ redirect: `/login?next=${encodeURIComponent(path)}` });
  });

  it("turns away a moderator who is not the owner", async () => {
    h.session = { id: "acct-mod", name: "Mod", role: "moderator" };
    expect(await call(handler, path)).toEqual({ redirect: "/moderation" });
  });

  it("renders for the owner, with links and brand images on the serving host", async () => {
    const { response } = await call(handler, path);
    expect(response!.status).toBe(200);
    expect(response!.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    const html = await response!.text();
    expect(html).toContain(`${ORIGIN}/brand/email/wordmark.svg`);
    expect(html).not.toContain("localhost");
  });
});

describe("preview origin", () => {
  const wordmarkOf = async (headers: Record<string, string>) => {
    const response = await moderation(new Request(`http://localhost:3000/email-preview/moderation`, { headers }));
    return (await response.text()).match(/src="([^"]*wordmark\.svg)"/)?.[1];
  };

  it("follows the Host header when request.url says localhost", async () => {
    expect(await wordmarkOf({ host: "127.0.0.1:3200" })).toBe("http://127.0.0.1:3200/brand/email/wordmark.svg");
  });

  it("prefers the proxy's forwarded host and protocol (Vercel)", async () => {
    expect(
      await wordmarkOf({ host: "internal:3000", "x-forwarded-host": "whererat.com", "x-forwarded-proto": "https" }),
    ).toBe("https://whererat.com/brand/email/wordmark.svg");
  });
});

