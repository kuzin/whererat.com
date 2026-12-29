"use client";

import { RatMark } from "@/components/ui/rat-mark";
import { useEffect, useRef, useState } from "react";

const SHOW_AFTER_PX = 400;
// Base distance from the bottom of the viewport (matches `bottom-5` / `sm:bottom-6`).
const BASE_OFFSET_PX = 20;
const BASE_OFFSET_PX_SM = 24;

export function ScrollToTop() {
    const [visible, setVisible] = useState(false);
    const wrapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const mq = window.matchMedia("(min-width: 640px)");
        let base = mq.matches ? BASE_OFFSET_PX_SM : BASE_OFFSET_PX;
        const syncBase = () => {
            base = mq.matches ? BASE_OFFSET_PX_SM : BASE_OFFSET_PX;
        };

        const footer = document.querySelector<HTMLElement>("footer");
        let raf = 0;
        let lastVisible = false;

        const apply = () => {
            raf = 0;
            const shouldShow = window.scrollY > SHOW_AFTER_PX;
            if (shouldShow !== lastVisible) {
                lastVisible = shouldShow;
                setVisible(shouldShow);
            }

            let lift = base;
            if (footer) {
                const rect = footer.getBoundingClientRect();
                const overlap = window.innerHeight - rect.top;
                if (overlap > 0) lift = base + overlap;
            }
            if (wrapRef.current) {
                wrapRef.current.style.bottom = `${lift}px`;
            }
        };

        const schedule = () => {
            if (raf) return;
            raf = requestAnimationFrame(apply);
        };

        apply();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        mq.addEventListener("change", syncBase);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            mq.removeEventListener("change", syncBase);
        };
    }, []);

    const handleClick = () => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    };

    return (
        <div
            ref={wrapRef}
            className={`group fixed right-5 z-40 transition-[opacity,transform,translate] duration-200 sm:right-6 ${
                visible ? "opacity-100" : "pointer-events-none invisible translate-y-3 opacity-0"
            }`}
            style={{ bottom: `${BASE_OFFSET_PX}px` }}
        >
        {/* Hides behind the button and pops up when you point at it. */}
        <RatMark
            pose="look"
            size={30}
            className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 transition-[translate] duration-200 group-focus-within:-translate-y-7 group-hover:-translate-y-7"
        />
        <button
            type="button"
            onClick={handleClick}
            aria-label="Scroll to top"
            title="Scroll to top"
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border text-stone-900 shadow-card outline-none focus-visible:ring-2 focus-visible:ring-stone-950/40 focus-visible:ring-offset-2 active:brightness-[0.97] dark:text-stone-100 dark:focus-visible:ring-amber-400/55 dark:focus-visible:ring-offset-stone-900"
            style={{
                backgroundColor: "var(--wr-card-bg)",
                borderColor: "var(--wr-btn-ghost-border)",
            }}
        >
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
            >
                <polyline points="18 15 12 9 6 15" />
            </svg>
        </button>
        </div>
    );
}
