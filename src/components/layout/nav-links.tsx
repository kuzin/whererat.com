"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ModeratorSession } from "@/lib/auth";
import { CloseIcon, FilmIcon, MenuIcon, NewsIcon, PencilIcon, ShieldIcon } from "@/components/ui/icons";

export function NavLinks({ session }: { session?: ModeratorSession }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [pathname]);

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMobileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const currentPage = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const ghostLink = (href: string, label: string) => {
    return (
      <Link
        className="wr-btn-ghost"
        href={href}
        aria-current={currentPage(href) ? "page" : undefined}
      >
        {label}
      </Link>
    );
  };

  const desktopLinks = (
    <>
      {ghostLink("/", "Browse")}
      {ghostLink("/news", "News")}
      {session ? ghostLink("/moderation", "Moderate") : null}
      <Link
        className="wr-btn-primary"
        href="/submit"
        aria-current={currentPage("/submit") ? "page" : undefined}
      >
        Submit
      </Link>
      {session ? (
        <>
          <Link
            className="inline-flex h-11 items-center justify-center overflow-hidden rounded-xl border border-[var(--wr-card-border)] outline-none transition shadow-control hover:shadow-none focus-visible:ring-2 focus-visible:ring-stone-950/40 focus-visible:ring-offset-2 dark:border-white/22 dark:focus-visible:ring-amber-400/55"
            href="/profile"
            title={session.name}
            aria-label="Edit profile"
          >
            <Image
              src={session.avatarUrl}
              alt=""
              width={40}
              height={40}
              className="h-11 w-11 object-cover"
            />
          </Link>
        </>
      ) : null}
    </>
  );

  const mobileItem = (href: string, label: string, icon: ReactNode, className = "") => (
    <li className={className}>
      <Link
        href={href}
        onClick={() => setMobileOpen(false)}
        aria-current={currentPage(href) ? "page" : undefined}
        className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold text-stone-900 outline-none transition-colors hover:bg-stone-100 focus-visible:bg-stone-100 aria-[current=page]:bg-[color-mix(in_srgb,var(--wr-brand-mark)_14%,transparent)] aria-[current=page]:text-orange-900 dark:text-stone-100 dark:hover:bg-white/6 dark:focus-visible:bg-white/6 dark:aria-[current=page]:text-orange-200"
      >
        <span className="flex w-7 shrink-0 justify-center text-orange-700 dark:text-orange-400">{icon}</span>
        {label}
      </Link>
    </li>
  );

  return (
    <div ref={rootRef} className="text-sm">
      <div className="flex items-center gap-2 md:hidden">
        <Link
          className="wr-btn-primary max-[359px]:hidden"
          href="/submit"
          aria-current={currentPage("/submit") ? "page" : undefined}
        >
          Submit
        </Link>
        <button
          ref={buttonRef}
          type="button"
          className="wr-btn-ghost h-11 w-11 shrink-0 cursor-pointer p-0"
          aria-label="Menu"
          aria-expanded={mobileOpen}
          aria-controls="wr-mobile-nav"
          onClick={() => setMobileOpen((value) => !value)}
        >
          {mobileOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </div>

      <div className="hidden items-center gap-2 md:flex">{desktopLinks}</div>

      {mobileOpen ? (
        <ul
          id="wr-mobile-nav"
          className="wr-mobile-nav-enter absolute right-4 top-[calc(100%+0.5rem)] z-40 grid w-60 gap-0.5 rounded-2xl border border-[var(--wr-input-border)] bg-[var(--wr-card-bg)] p-1.5 shadow-overlay sm:right-6 md:hidden"
        >
          {mobileItem("/", "Browse", <FilmIcon size={20} />)}
          {mobileItem("/news", "News", <NewsIcon size={20} />)}
          {mobileItem("/submit", "Submit a sighting", <PencilIcon size={20} />, "min-[360px]:hidden")}
          {session ? (
            <>
              {mobileItem("/moderation", "Moderate", <ShieldIcon size={20} />)}
              {mobileItem(
                "/profile",
                "Edit profile",
                <Image
                  src={session.avatarUrl}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-md object-cover"
                />,
                "mt-1 border-t border-[var(--wr-divider)] pt-1",
              )}
            </>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
