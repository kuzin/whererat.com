import type { Metadata } from "next";
import { ErrorNotice } from "@/components/ui/notice";
import { RatMark } from "@/components/ui/rat-mark";
import { loginModerator } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Moderator Login",
  description: "Sign in to access the WhereRat moderation queue.",
  robots: {
    index: false,
    follow: false,
  },
};

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const ERRORS: Record<string, { title: string; body: string }> = {
  invalid: { title: "Login failed", body: "That username or password didn’t work." },
  "too-many-attempts": { title: "Too many login attempts", body: "Wait a few minutes, then try again." },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const params = searchParams ? await searchParams : {};
  const next = single(params.next) ?? "/moderation";

  const errorCode = single(params.error) ?? "";
  const error = Object.hasOwn(ERRORS, errorCode) ? ERRORS[errorCode] : undefined;

  return (
    <main className="wr-page-shell max-w-md flex flex-1 flex-col justify-center py-20">
      <section className="wr-card relative p-6 sm:p-8">
        {/* Peers over the top of the card. */}
        <RatMark pose="look" size={46} className="absolute bottom-full left-1/2 -mb-1 -translate-x-1/2" />
        <h1 className="wr-title-page mb-6 text-center text-stone-950 dark:text-stone-50">Log in</h1>
        {error ? <ErrorNotice title={error.title} className="mb-5">{error.body}</ErrorNotice> : null}
        <form action={loginModerator} className="grid gap-4">
          <input name="next" type="hidden" value={next} />
          <label className="flex flex-col gap-2 text-sm font-bold text-stone-800 dark:text-stone-200">
            Username
            <input
              name="username"
              required
              autoComplete="username"
              className="wr-input"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold text-stone-800 dark:text-stone-200">
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="wr-input"
            />
          </label>
          <button type="submit" className="wr-btn-primary mt-2">
            Log in
          </button>
        </form>
      </section>
    </main>
  );
}
