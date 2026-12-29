import type { Metadata } from "next";
import { getPublishedNewsItems, type NewsItemType } from "@/lib/news-store";
import { TYPE_STYLES, ArticleView } from "@/components/news/article-view";
import { NewsDesktopLayout } from "@/components/news/news-desktop-layout";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
    title: "News",
    description: "Announcements, updates, and community news from the WhereRat team.",
    alternates: {
        canonical: "/news",
    },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(v: string | string[] | undefined) {
    return Array.isArray(v) ? v[0] : v;
}

export default async function NewsPage({
    searchParams,
}: {
    searchParams?: SearchParams;
}) {
    const params = searchParams ? await searchParams : {};
    const requestedId = single(params.post);

    const items = await getPublishedNewsItems();

    return (
        <main className="wr-page-shell pt-10 pb-20">
            <PageHeader
                title="News"
                description="Announcements, updates, and community news from the WhereRat team."
                className="mb-8"
            />

            {items.length === 0 ? (
                <EmptyState title="Nothing here yet.">Check back soon.</EmptyState>
            ) : (
                <>
                    {/* Mobile: blog-style feed — all articles stacked */}
                    <div className="lg:hidden">
                        {items.length > 1 && (
                            <nav className="mb-8 flex flex-col gap-0.5">
                                {items.map((item) => {
                                    const dot = TYPE_STYLES[item.type as NewsItemType]?.dot ?? TYPE_STYLES.update.dot;
                                    const shortDate = item.publishedAt!.toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                    });
                                    return (
                                        <a
                                            key={item.id}
                                            href={`#post-${item.id}`}
                                            className="group flex items-stretch gap-2.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-stone-900/4 dark:hover:bg-white/4"
                                        >
                                            <span className={`w-1.5 shrink-0 rounded-full opacity-35 transition-opacity group-hover:opacity-65 ${dot}`} />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold leading-snug text-stone-700 transition-colors group-hover:text-stone-950 dark:text-stone-300 dark:group-hover:text-stone-200">
                                                    {item.title}
                                                </p>
                                                <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">{shortDate}</p>
                                            </div>
                                            <svg
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden
                                                className="shrink-0 self-center text-stone-400 opacity-60 transition-opacity group-hover:opacity-100 dark:text-stone-500"
                                            >
                                                <polyline points="9 18 15 12 9 6" />
                                            </svg>
                                        </a>
                                    );
                                })}
                            </nav>
                        )}
                        <div className="space-y-6">
                            {items.map((item) => (
                                <div key={item.id} id={`post-${item.id}`} className="wr-card scroll-mt-24 p-5 sm:p-8">
                                    <ArticleView item={item} titleAs="h2" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Desktop: scroll-spy sidebar + all articles */}
                    <NewsDesktopLayout items={items} initialId={requestedId} />
                </>
            )}
        </main>
    );
}
