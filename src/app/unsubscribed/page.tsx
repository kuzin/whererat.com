import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";

export const metadata: Metadata = {
    title: "Unsubscribed",
    robots: "noindex",
};

type Props = {
    searchParams: Promise<{ status?: string }>;
};

export default async function UnsubscribedPage({ searchParams }: Props) {
    const { status } = await searchParams;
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
                : "This unsubscribe link is no longer valid — you may have already been unsubscribed."}
        </StatusPage>
    );
}
