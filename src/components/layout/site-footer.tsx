import Link from "next/link";
import type { ModeratorSession } from "@/lib/auth";
import { logoutModerator } from "@/app/login/actions";
import { DribbbleIcon, GitHubIcon, InstagramIcon, LinkedInIcon, XIcon } from "@/components/ui/icons";
import { RatMark } from "@/components/ui/rat-mark";

const LINKS = [
  { label: "About", href: "/about" },
  { label: "Guidelines", href: "/guidelines" },
  { label: "Privacy", href: "/privacy" },
];

const SOCIAL = [
  { label: "LinkedIn", Icon: LinkedInIcon, href: "https://www.linkedin.com/in/mikekuzin" },
  { label: "X", Icon: XIcon, href: "https://x.com/kuzin" },
  { label: "Instagram", Icon: InstagramIcon, href: "https://instagram.com/kuzin" },
  { label: "Dribbble", Icon: DribbbleIcon, href: "https://dribbble.com/kuzin" },
  { label: "GitHub", Icon: GitHubIcon, href: "https://github.com/kuzin" },
];

const linkClass =
  "text-sm font-medium text-stone-600 transition hover:text-stone-950 dark:text-stone-300 dark:hover:text-white";

export function SiteFooter({ session }: { session?: ModeratorSession }) {
  return (
    <footer className="relative z-0 border-t border-[var(--wr-footer-rule)] bg-[var(--wr-footer-bg)] text-[var(--wr-footer-fg)] transition-colors duration-150">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Naps on the footer's top edge, on the left, clear of the back-to-top button. */}
        <RatMark pose="sleep" size={50} className="absolute bottom-full left-6 -mb-1 sm:left-10" />

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 pt-10 pb-5">
          <Link href="/" className="inline-block rounded-lg" aria-label="WhereRat home">
            <span aria-hidden className="wr-brand-wordmark block h-7" />
          </Link>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600 dark:text-stone-400">
            <p>
              © {new Date().getFullYear()}{" "}
              <a
                href="https://kuzn.me"
                target="_blank"
                rel="noreferrer"
                className="underline decoration-stone-400/60 underline-offset-2 hover:decoration-current"
              >
                kuz
              </a>
              {" "}· For Kaitlyn.{" "}
              <span className="group/heart relative inline-block">
                ❤️
                <RatMark
                  pose="stand"
                  size={22}
                  className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 translate-y-2 opacity-0 transition-[opacity,translate] duration-200 group-hover/heart:translate-y-0 group-hover/heart:opacity-100"
                />
              </span>
            </p>
            {session ? (
              <form action={logoutModerator}>
                <button
                  type="submit"
                  className="text-sm font-medium text-red-700 transition hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                >
                  Log out
                </button>
              </form>
            ) : (
              <Link href="/login" className={linkClass}>
                Login
              </Link>
            )}
          </div>
          <div className="-mx-2 flex items-center gap-1">
            {SOCIAL.map(({ label, Icon, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                title={label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition hover:bg-[var(--wr-inset-bg)] hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
              >
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
