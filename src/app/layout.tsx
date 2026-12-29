import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import {
  MODERATOR_SESSION_COOKIE,
  parseModeratorSession,
  type ModeratorSession,
} from "@/lib/auth";
import { SiteMasthead } from "@/components/layout/site-masthead";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTop } from "@/components/ui/scroll-to-top";
import { TooltipProvider } from "@/components/ui/tooltip-provider";
import { Suspense } from "react";
import { ToastNotifications } from "./toast-notifications";
import { getStoredModeratorById } from "@/lib/user-store";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Headings. */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
  weight: "800",
});

export const metadata: Metadata = {
  title: {
    default: "WhereRat",
    template: "%s | WhereRat",
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://whererat.com"),
  applicationName: "WhereRat",
  description: "Spoiler-aware catalog of rat appearances in film and TV, with community sightings.",
  keywords: [
    "WhereRat",
    "rat sightings",
    "movie catalog",
    "IMDb rat scenes",
    "film database",
  ],
  // "./" resolves to the page being served, so a page without its own canonical points at itself.
  alternates: {
    canonical: "./",
  },
  robots: {
    index: true,
    follow: true,
  },
  // Titles and descriptions are filled in from each page's own; the image and icons come from
  // the opengraph-image, icon, apple-icon and favicon files in this folder.
  openGraph: {
    type: "website",
    url: "./",
    siteName: "WhereRat",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
  },
  // Only needed for Search Console's "HTML tag" method; DNS verification doesn't use it.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  },
  appleWebApp: {
    title: "WhereRat",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8ed" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1917" },
  ],
};

/**
 * Dark styles hang off a `dark` class on <html>, which follows the device setting. Runs
 * inline in <head> so the class is there before the first paint.
 */
const COLOR_SCHEME_SCRIPT = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function a(){document.documentElement.classList.toggle("dark",m.matches)}a();m.addEventListener("change",a)})()`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieSession = parseModeratorSession(
    cookieStore.get(MODERATOR_SESSION_COOKIE)?.value,
  );
  let session: ModeratorSession | undefined = cookieSession;

  if (cookieSession) {
    try {
      const persistedAccount = await getStoredModeratorById(cookieSession.id);
      if (persistedAccount) {
        session = {
          id: persistedAccount.id,
          username: persistedAccount.username,
          name: persistedAccount.name,
          email: persistedAccount.email,
          avatarUrl: persistedAccount.avatarUrl,
          role: persistedAccount.role,
        };
      }
    } catch {
      session = cookieSession;
    }
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground min-h-full transition-colors duration-150">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-stone-900 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:outline-none dark:focus:bg-white dark:focus:text-stone-900"
        >
          Skip to main content
        </a>
        <TooltipProvider>
          <div className="wr-shell flex min-h-screen flex-col">
            <SiteMasthead session={session} />
            <div className="relative flex min-h-0 flex-1 flex-col">
              <div id="main-content" className="flex min-h-0 flex-1 flex-col">{children}</div>
              <SiteFooter session={session} />
            </div>
          </div>
          <ScrollToTop />
          <Suspense><ToastNotifications /></Suspense>
        </TooltipProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
