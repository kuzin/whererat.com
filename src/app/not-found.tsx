import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";

export default function NotFound() {
  return (
    <StatusPage
      title="Nothing here but rats."
      actions={
        <Link href="/#catalog" className="wr-btn-ghost">
          ← Back to catalog
        </Link>
      }
    >
      This page doesn&apos;t exist or has been moved. (404)
    </StatusPage>
  );
}
