"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CloseIcon } from "@/components/ui/icons";

type ModalShellProps = {
    title: string;
    /** `alertdialog` is for confirmations that interrupt the person. */
    role?: "dialog" | "alertdialog";
    /** Extra classes for the modal panel: include its max width and background. */
    containerClassName?: string;
    /** Extra classes for the scrollable body. When provided, replaces the default scroll and padding classes. */
    bodyClassName?: string;
    children?: ReactNode;
    footer: ReactNode;
} & (
    | { /** For modals opened by the URL: the page without the modal. */ closeHref: string; onClose?: never }
    | { closeHref?: never; onClose: () => void }
);

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const BAR = "shrink-0 border-stone-900/10 px-5 py-4 sm:px-6 dark:border-white/10";

/** The one modal: edit forms and confirmations. Escape closes it and Tab stays inside. */
export function ModalShell({
    title,
    closeHref,
    onClose,
    role = "dialog",
    containerClassName = "max-w-3xl bg-white dark:border-white/20 dark:bg-stone-900",
    bodyClassName = "overflow-x-hidden overflow-y-auto px-5 sm:px-6",
    children,
    footer,
}: ModalShellProps) {
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);

    // Read while rendering, because an autofocused child has already taken focus by the time effects run.
    const [opener] = useState(() => (typeof document === "undefined" ? null : document.activeElement));

    useEffect(() => {
        const panel = panelRef.current;
        // An autofocused child wins; otherwise start at the top of the modal.
        if (!panel?.contains(document.activeElement)) panel?.focus({ preventScroll: true });
        return () => {
            if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
        };
    }, [opener]);

    const onKeyDown = (event: KeyboardEvent) => {
        // A confirmation can sit inside another modal: only the innermost one reacts.
        event.stopPropagation();
        if (event.key === "Escape") {
            event.preventDefault();
            headerRef.current?.querySelector<HTMLElement>("[data-modal-close]")?.click();
            return;
        }
        if (event.key !== "Tab") return;
        const stops = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter(
            (element) => element.tabIndex >= 0 && element.getClientRects().length > 0,
        );
        const active = document.activeElement;
        const atEdge = event.shiftKey
            ? active === stops[0] || active === panelRef.current
            : active === stops.at(-1);
        if (!atEdge && panelRef.current?.contains(active)) return;
        event.preventDefault();
        stops.at(event.shiftKey ? -1 : 0)?.focus();
    };

    const closeProps = {
        "data-modal-close": true,
        "aria-label": "Close",
        title: "Close",
        className: "wr-btn-ghost h-9 w-9 shrink-0 px-0 py-0",
        children: <CloseIcon size={16} />,
    };

    return (
        // tabIndex keeps focus, and so the keys, in the modal after a click on the backdrop.
        <div
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-6 outline-none"
        >
            <div
                ref={panelRef}
                role={role}
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={`flex w-full flex-col overflow-hidden rounded-2xl border border-[var(--wr-card-border)] shadow-overlay outline-none ${containerClassName}`}
                style={{ maxHeight: "min(92dvh, calc(100dvh - 3rem))" }}
            >
                <div ref={headerRef} className={`flex items-center gap-3 border-b ${BAR}`}>
                    <h2 id={titleId} className="wr-title-sm min-w-0 flex-1 break-words text-stone-950 dark:text-stone-100">
                        {title}
                    </h2>
                    {closeHref !== undefined ? (
                        <Link href={closeHref} {...closeProps} />
                    ) : (
                        <button type="button" onClick={onClose} {...closeProps} />
                    )}
                </div>

                {children ? <div className={`min-h-0 flex-1 ${bodyClassName}`}>{children}</div> : null}

                <div className={`flex flex-col gap-3 border-t sm:flex-row sm:justify-end ${BAR}`}>{footer}</div>
            </div>
        </div>
    );
}
