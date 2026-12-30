import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusPage } from "@/components/layout/status-page";

export const metadata: Metadata = {
    title: "Unsubscribed",
    robots: "noindex",
};

type Props = {
    searchParams: Promise<{ status?: string; token?: string | string[] }>;
};

export default async function UnsubscribedPage({ searchParams }: Props) {
    const { status, token } = await searchParams;
    // Footers of past submission e-mails link here with the token, not to the route that uses it.
    if (!status && typeof token === "string") {
        redirect(`/api/unsubscribe?token=${encodeURIComponent(token)}`);
    }
    const isOk = status === "ok";

    return (
        <StatusPage
            pose="stand"
            title={isOk ? "You're unsubscribed" : "Link not recognised"}
            actions={
                <Link href="/" className="wr-btn-ghost">
                    Back to WhereRat
                </Link>
            }
        >
            {isOk
                ? "You've been removed from WhereRat update emails. You won't receive any more newsletters."
                : "This unsubscribe link is no longer valid. You may already be unsubscribed."}
        </StatusPage>
    );
}
