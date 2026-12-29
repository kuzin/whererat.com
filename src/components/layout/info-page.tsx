import type { ReactNode } from "react";
import { RatMark, type RatPose } from "@/components/ui/rat-mark";
import { PageHeader } from "@/components/layout/page-header";

export type InfoPageSection = { id: string; title: string; body: ReactNode };

/**
 * Static text page (About, Guidelines, Privacy): the shared page header, then one readable
 * column of sections. Wide screens also get section links that stay in view beside it.
 */
export function InfoPageShell({
  title,
  description,
  lead,
  sections,
  rat,
}: {
  title: string;
  description: string;
  /** Shown above the sections, for the one thing most people came for. */
  lead?: ReactNode;
  sections: InfoPageSection[];
  /** The rat waiting at the end for anyone who reads that far. */
  rat: RatPose;
}) {
  return (
    <main className="wr-page-shell pt-10 pb-24">
      <PageHeader title={title} description={description} className="mb-10" />
      <div className="grid gap-x-16 lg:grid-cols-[12rem_minmax(0,44rem)]">
        <nav aria-label="On this page" className="sticky top-28 hidden self-start lg:block">
          <ul className="space-y-1 border-l border-[var(--wr-divider)]">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px block border-l-2 border-transparent py-1 pl-4 text-sm font-medium text-stone-600 transition-colors hover:border-[var(--wr-brand-mark)] hover:text-stone-950 dark:text-stone-300 dark:hover:text-white"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          {lead ? <div className="mb-10">{lead}</div> : null}
          <div className="divide-y divide-[var(--wr-divider)]">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-title`}
                className="scroll-mt-20 py-8 first:pt-0 last:pb-0"
              >
                <h2 id={`${section.id}-title`} className="wr-title-section text-stone-950 dark:text-stone-50">
                  {section.title}
                </h2>
                <div className="mt-3 space-y-3 leading-relaxed text-stone-700 dark:text-stone-300 [&_a]:font-semibold [&_a]:text-orange-800 [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-orange-300 [&_li]:pl-1 [&_strong]:text-stone-950 dark:[&_strong]:text-stone-50 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:marker:text-[var(--wr-brand-mark)]">
                  {section.body}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-10 flex justify-end border-b border-[var(--wr-divider)] pr-4">
            <RatMark pose={rat} size={34} facing="left" className="-mb-0.5" />
          </div>
        </div>
      </div>
    </main>
  );
}
