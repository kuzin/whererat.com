import Image from "next/image";
import { RatMark, ratPoseFor } from "@/components/ui/rat-mark";
import { SightingMarkdown } from "@/components/ui/sighting-markdown";
import type { NewsItem, NewsItemType } from "@/lib/news-store";

const NEWS_TYPE_LABELS: Record<NewsItemType, string> = {
    announcement: "Announcement",
    "product-news": "Product news",
    community: "Community",
    update: "Update",
};

function typeLabel(type: NewsItemType) {
    return NEWS_TYPE_LABELS[type] ?? type;
}

export function TypeChip({ type }: { type: NewsItemType }) {
    return (
        <span className="inline-flex items-center rounded-lg bg-[color-mix(in_srgb,var(--wr-brand-mark)_14%,transparent)] px-2.5 py-1 text-xs font-bold text-orange-900 dark:text-orange-200">
            {typeLabel(type)}
        </span>
    );
}

export function ArticleView({
    item,
    titleAs: Title = "h1",
}: {
    item: NewsItem;
    titleAs?: "h1" | "h2";
}) {
    const pubDate = item.publishedAt!;
    const formattedDate = pubDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    return (
        <article>
            {item.imageUrl && (
                <div className="relative mb-8 aspect-[5/3] w-full overflow-hidden rounded-xl sm:aspect-[5/2]">
                    <Image
                        src={item.imageUrl}
                        alt={item.imageAlt ?? ""}
                        fill
                        className="object-cover"
                        style={{
                            objectPosition: `${item.imagePositionX}% ${item.imagePositionY}%`,
                            ...(item.imageZoom !== 1 && {
                                transform: `scale(${item.imageZoom})`,
                                transformOrigin: `${item.imagePositionX}% ${item.imagePositionY}%`,
                            }),
                        }}
                        sizes="(max-width: 1024px) 100vw, 700px"
                        priority
                    />
                </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <TypeChip type={item.type} />
                <time dateTime={pubDate.toISOString()} className="text-sm text-stone-600 dark:text-stone-400">
                    {formattedDate}
                </time>
            </div>

            <Title className="wr-title-section mt-3 text-stone-950 sm:text-3xl dark:text-stone-50">
                {item.title}
            </Title>

            <div className="mt-6">
                <SightingMarkdown markdown={item.body} trustedImages />
            </div>

            <div className="mt-8 flex items-center gap-3 border-t border-stone-900/10 pt-6 dark:border-white/10">
                <Image
                    src={item.authorAvatarUrl || "/brand/rat.svg"}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
                <div>
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{item.authorName}</p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">WhereRat team</p>
                </div>
                {/* Someone else worked on this one too: a different rat for each post. */}
                <RatMark pose={ratPoseFor(item.title)} size={26} facing="left" className="ml-auto self-end" />
            </div>
        </article>
    );
}
