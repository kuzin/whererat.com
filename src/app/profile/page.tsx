import Image from "next/image";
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
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title={account.name}
          media={
            <Image
              src={account.avatarUrl}
              alt={`${account.name} profile picture`}
              width={160}
              height={160}
              className="h-20 w-20 rounded-2xl border border-[var(--wr-card-border)] object-cover shadow-control"
            />
          }
          description={
            <>
              @{account.username} · {account.role} · <span className="break-all">{account.email}</span>
            </>
          }
        />

        <div className="space-y-6">
          <section className="wr-card p-6 sm:p-7">
            <h2 className="wr-title-section">Profile settings</h2>
            <form action={updateProfile} className="mt-6 grid gap-4">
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
                  className="wr-input opacity-80"
                />
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Usernames are managed by admins. Contact an admin if you need to change yours.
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
                <p className="wr-input flex items-center font-medium capitalize" data-testid="profile-role">
                  {account.role}
                </p>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  Roles are managed by an owner on the Users page.
                </p>
              </div>
              <AvatarUploadField initialAvatarUrl={account.avatarUrl} displayName={account.name} />
              <button type="submit" className="wr-btn-primary">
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
              <button type="submit" className="wr-btn-primary">
                Update password
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
