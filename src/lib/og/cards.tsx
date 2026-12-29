/* Everything here is drawn to a PNG by next/og, not to the DOM. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_CREAM, BRAND_INK, BRAND_ORANGE } from "@/lib/brand";
import { loadPoster, POSTER_HEIGHT, POSTER_WIDTH } from "@/lib/og/poster";
import type { TitleShare } from "@/lib/title-share";

const SIZE = { width: 1200, height: 630 };
const RAT_RATIO = 293.29 / 252.34;
const WORDMARK_RATIO = 799.2 / 187.86;

async function loadFonts() {
  const data = await readFile(join(process.cwd(), "assets/fonts/bricolage-grotesque-800.ttf"));
  return [{ name: "Bricolage Grotesque", data, weight: 800 as const, style: "normal" as const }];
}

/** Brand SVGs carry no colour of their own; tint one and inline it. */
function tinted(svg: string, color: string): string {
  const filled = svg.replace(/ fill="#000"/g, "").replace("<svg ", `<svg fill="${color}" `);
  return `data:image/svg+xml;base64,${Buffer.from(filled).toString("base64")}`;
}

async function loadBrand() {
  const [rat, wordmark] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/rat.svg"), "utf8"),
    readFile(join(process.cwd(), "public/brand/logo.svg"), "utf8"),
  ]);
  return {
    rat: (color: string) => tinted(rat, color),
    wordmark: (color: string) => tinted(wordmark, color),
  };
}

/** The site-wide card: wordmark and tagline beside the rat, on flat brand orange. */
export async function renderSiteCard() {
  const [fonts, brand] = await Promise.all([loadFonts(), loadBrand()]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          background: BRAND_ORANGE,
          color: BRAND_CREAM,
          fontFamily: "Bricolage Grotesque",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <img alt="" src={brand.wordmark(BRAND_CREAM)} width={580} height={580 / WORDMARK_RATIO} />
          <div style={{ marginTop: 36, fontSize: 38 }}>An obsessive guide to rats on film.</div>
        </div>
        <img alt="" src={brand.rat(BRAND_CREAM)} width={400} height={400 / RAT_RATIO} />
      </div>
    ),
    { ...SIZE, fonts },
  );
}

/** Satori has no text-fit, so step the size down as titles get longer. */
function titleFontSize(title: string): number {
  if (title.length <= 16) return 88;
  if (title.length <= 32) return 72;
  if (title.length <= 60) return 56;
  return 44;
}

/** A film or show: poster, title, year and how many sightings. Never anything spoilery. */
export async function renderTitleCard({ movie, sightingCount, countLabel }: TitleShare) {
  const [fonts, brand, poster] = await Promise.all([loadFonts(), loadBrand(), loadPoster(movie.posterUrl)]);
  const title = movie.title.length > 100 ? `${movie.title.slice(0, 99).trimEnd()}…` : movie.title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: 60,
          background: BRAND_CREAM,
          color: BRAND_INK,
          fontFamily: "Bricolage Grotesque",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: POSTER_WIDTH,
            height: POSTER_HEIGHT,
            flexShrink: 0,
            borderRadius: 24,
            overflow: "hidden",
            background: BRAND_ORANGE,
          }}
        >
          {poster ? (
            <img alt="" src={poster} width={POSTER_WIDTH} height={POSTER_HEIGHT} style={{ borderRadius: 24 }} />
          ) : (
            <img alt="" src={brand.rat(BRAND_CREAM)} width={240} height={240 / RAT_RATIO} />
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 680,
            height: POSTER_HEIGHT,
            marginLeft: 60,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div style={{ fontSize: 34, opacity: 0.65 }}>{String(movie.releaseYear)}</div>
            <div style={{ marginTop: 4, fontSize: titleFontSize(title), lineHeight: 1.08 }}>
              {title}
            </div>
            <div
              style={{
                marginTop: 28,
                padding: "12px 28px",
                borderRadius: 999,
                fontSize: 36,
                background: sightingCount > 0 ? BRAND_ORANGE : "#e7e0d5",
                color: sightingCount > 0 ? BRAND_CREAM : BRAND_INK,
              }}
            >
              {countLabel}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <img alt="" src={brand.rat(BRAND_ORANGE)} width={56 * RAT_RATIO} height={56} />
            <img
              alt=""
              src={brand.wordmark(BRAND_INK)}
              width={44 * WORDMARK_RATIO}
              height={44}
              style={{ marginLeft: 18 }}
            />
          </div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      fonts,
      // The count changes as sightings are approved, so don't use next/og's immutable default.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    },
  );
}
