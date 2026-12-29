import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  MODERATOR_SESSION_COOKIE,
} from "@/lib/auth";
import { verifyModeratorSession } from "@/lib/moderator-session";
import { getStoredModeratorById } from "@/lib/user-store";
import { updatePassword, updateProfile } from "./actions";
import { AvatarUploadField } from "@/components/forms/avatar-upload-field";
import { PageHeader } from "@/components/layout/page-header";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage moderator profile details, avatar, and password.",
  robots: {
    index: false,
    follow: false,
  },
};

const PROFILE_FORM_ID = "profile-form";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const cookieStore = await cookies();
  const session = await verifyModeratorSession(
    cookieStore.get(MODERATOR_SESSION_COOKIE)?.value,
  );

  if (!session) {
    redirect("/login?next=/profile");
  }

  const account = await getStoredModeratorById(session.id);
  await searchParams;

  if (!account) {
    redirect("/login?next=/profile");
  }

  return (
    <main className="wr-page-shell pt-10 pb-20">
      <div className="mx-auto max-w-4xl">
        <PageHeader
          title={account.name}
          description={
            <>
              @{account.username} · {account.role} · <span className="break-all">{account.email}</span>
            </>
          }
        />

        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_15rem]">
          {/* First on phones, beside the settings on wider screens. */}
          <aside className="wr-card p-6 md:col-start-2">
            <AvatarUploadField
              form={PROFILE_FORM_ID}
              initialAvatarUrl={account.avatarUrl}
              displayName={account.name}
              stacked
            />
          </aside>

          <div className="space-y-6 md:col-start-1 md:row-start-1">
          <section className="wr-card p-6 sm:p-7">
            <h2 className="wr-title-section">Profile settings</h2>
            <form id={PROFILE_FORM_ID} action={updateProfile} className="mt-6 grid gap-4">
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Display name
                <input
                  name="name"
                  required
                  defaultValue={account.name}
                  className="wr-input"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Username
                <input
                  value={`@${account.username}`}
                  disabled
                  readOnly
                  className="wr-input border-transparent bg-[var(--wr-inset-bg)] text-stone-600 dark:text-stone-300"
                />
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Ask an owner if you need to change it.
                </span>
              </label>
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={account.email}
                  className="wr-input"
                />
              </label>
              <div className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Role
                <p className="wr-input flex items-center border-transparent bg-[var(--wr-inset-bg)] font-medium capitalize text-stone-600 dark:text-stone-300" data-testid="profile-role">
                  {account.role}
                </p>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Only an owner can change it.
                </p>
              </div>
              <button type="submit" className="wr-btn-primary sm:justify-self-start">
                Save profile changes
              </button>
            </form>
          </section>

          <section className="wr-card p-6 sm:p-7">
            <h2 className="wr-title-section">Update password</h2>
            <form action={updatePassword} className="mt-6 grid gap-4">
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Current password
                <input
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="wr-input"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                New password
                <input
                  name="nextPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="wr-input"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-bold text-stone-700 dark:text-stone-200">
                Confirm new password
                <input
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="wr-input"
                />
              </label>
              <button type="submit" className="wr-btn-primary sm:justify-self-start">
                Update password
              </button>
            </form>
          </section>
          </div>
        </div>
      </div>
    </main>
  );
}
