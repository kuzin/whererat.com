import Link from "next/link";
import type { ReactNode } from "react";
import { ActionMenuRow, type Action } from "@/components/ui/action-menu-row";

type PrimaryAction = {
    href: string;
    label: string;
    icon: ReactNode;
};

type Props = {
    /**
     * Back-navigation chevron on the left. Omit to skip.
     * `label` is the short destination name (e.g. "Catalog", "Moderation") —
     * shown as "< {label}" text when there is no `title`, and used as the
     * a11y "Back to {label}" tooltip in all cases.
     */
    back?: { href: string; label: string };
    /** Page title (the h1), next to the back chevron when there is one. */
    title?: string;
    /** One or two sentences under the title. */
    description?: ReactNode;
    /** Standard action buttons, collapse to "..." when more than ActionMenuRow's maxVisible. */
    actions?: Action[];
    /** Prominent primary action — icon-only on mobile, icon + label on `sm:` and up. Always visible. */
    primaryAction?: PrimaryAction;
    /** Tailwind class for the wrapper (e.g., `mb-6`). Defaults to a 6-unit bottom margin. */
    className?: string;
};

/**
 * The one page header: optional back chevron, title, description, ActionMenuRow on the right
 * (with auto-overflow), and an optional always-visible primary action button. Every page
 * except the homepage and the centered status pages starts with it.
 *
 * Convention for slotting actions:
 *  • **Submit / create** actions (the page's main CTA) belong in `primaryAction` —
 *    they sit OUTSIDE the overflow menu and are always visible (orange button).
 *  • **Delete / destructive** actions belong in `actions` and should be placed
 *    LAST so they fall to the bottom of the overflow dropdown. Always mark
 *    them with `danger: true`.
 *  • Everything else (edit, sync, external links, etc.) goes in `actions`,
 *    ordered by frequency-of-use (most-used first → most likely to stay inline
 *    when `ActionMenuRow` collapses to a `…` flyout).
 */
export function PageHeader({
    back,
    title,
    description,
    actions,
    primaryAction,
    className = "mb-6",
}: Props) {
    const backTooltip = back ? `Back to ${back.label.toLowerCase()}` : undefined;

    const backLinkColor = "text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-50";
    const chevron = (
        <svg
            width={title ? 22 : 16}
            height={title ? 22 : 16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path d="M15 18l-6-6 6-6" />
        </svg>
    );

    return (
        <div className={className}>
        <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                {back && (
                    title ? (
                        // With a title: chevron-only icon link, sr-only label
                        <Link
                            href={back.href}
                            title={backTooltip}
                            className={`-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${backLinkColor}`}
                        >
                            {chevron}
                            <span className="sr-only">{backTooltip}</span>
                        </Link>
                    ) : (
                        // No title: chevron + visible "Back to {label}" text
                        <Link
                            href={back.href}
                            title={backTooltip}
                            className={`-ml-1 inline-flex h-10 shrink-0 items-center gap-1 pr-2 text-sm font-semibold transition-colors ${backLinkColor}`}
                        >
                            {chevron}
                            <span>{backTooltip}</span>
                        </Link>
                    )
                )}
                {title && (
                    <h1 className="wr-title-page min-w-0 break-words text-stone-950 dark:text-stone-50">
                        {title}
                    </h1>
                )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {actions && actions.length > 0 && <ActionMenuRow actions={actions} />}
                {primaryAction && <PrimaryActionButton {...primaryAction} />}
            </div>
        </div>
        {description ? (
            <div className="mt-2 max-w-2xl leading-relaxed text-stone-700 dark:text-stone-300">{description}</div>
        ) : null}
        </div>
    );
}

function PrimaryActionButton({ href, label, icon }: PrimaryAction) {
    return (
        <>
            <Link
                href={href}
                className="wr-btn-primary h-11 w-11 px-0 sm:hidden"
                title={label}
            >
                {icon}
                <span className="sr-only">{label}</span>
            </Link>
            <Link
                href={href}
                className="wr-btn-primary hidden gap-1.5 text-sm sm:inline-flex"
            >
                {icon}
                {label}
            </Link>
        </>
    );
}
