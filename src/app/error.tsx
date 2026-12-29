"use client";

import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusPage
      title="Something went wrong."
      pose="run"
      actions={
        <>
          <button type="button" onClick={reset} className="wr-btn-primary">
            Try again
          </button>
          <Link href="/#catalog" className="wr-btn-ghost">
            ← Back to catalog
          </Link>
        </>
      }
    >
      An unexpected error occurred. Try refreshing the page.
    </StatusPage>
  );
}
