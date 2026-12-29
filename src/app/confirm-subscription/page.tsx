import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";
import { verifyOptInToken } from "@/lib/opt-in-token";
import { confirmNewsSubscription } from "./actions";

export const metadata: Metadata = {
  title: "Confirm subscription",
  robots: "noindex",
};

type Props = {
  searchParams: Promise<{ token?: string; status?: string }>;
};

export default async function ConfirmSubscriptionPage({ searchParams }: Props) {
  const { token, status } = await searchParams;
  const email = status ? undefined : verifyOptInToken(token);

  const view =
    status === "ok"
      ? {
          title: "You're subscribed",
          body: "Thanks! We'll send you WhereRat updates. Every email has an unsubscribe link.",
        }
      : status === "error"
        ? {
            title: "Something went wrong",
            body: "We couldn't save your subscription. Please try the link in your email again in a minute.",
          }
        : email
          ? {
              title: "Send me WhereRat updates?",
              body: `Confirm to subscribe ${email} to occasional WhereRat news. You can unsubscribe any time.`,
            }
          : {
              title: "Link not recognised",
              body: "This confirmation link is invalid or has expired (they last 7 days). You can opt in again the next time you submit a sighting.",
            };

  return (
    <StatusPage
      title={view.title}
      actions={
        <>
          {email ? (
            <form action={confirmNewsSubscription}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="wr-btn-primary">
                Yes, subscribe me
              </button>
            </form>
          ) : null}
          <Link href="/" className="wr-btn-ghost">
            Back to WhereRat
          </Link>
        </>
      }
    >
      {view.body}
    </StatusPage>
  );
}
