/**
 * Turns a poster's accent color into the deep header gradient on a title page.
 *
 * Simply darkening or mixing with black turns yellow into olive mud, so this works in OKLCH:
 * lightness is fixed (white text always reads on it), strong colors are toned down, and yellows
 * are turned toward amber, which is what a dark yellow looks like to the eye.
 */
export type BannerShade = { from: string; to: string };

const BRAND_ACCENT = "#c2410c";

function toOklch(hex: string): { c: number; h: number } | undefined {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return undefined;
  const value = Number.parseInt(match[1]!, 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255].map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { c: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}

function deepHue(hue: number): number {
  if (hue >= 65 && hue < 118) return 58; // yellow → amber
  if (hue >= 118 && hue < 140) return 148; // yellow-green → green
  return hue;
}

export function bannerShade(accent: string | undefined): BannerShade {
  const { c, h } = toOklch(accent ?? "") ?? toOklch(BRAND_ACCENT)!;
  const hue = Math.round(deepHue(h));
  const chroma = Math.min(c, 0.105);
  return {
    from: `oklch(0.27 ${(chroma * 0.6).toFixed(3)} ${hue})`,
    to: `oklch(0.45 ${chroma.toFixed(3)} ${hue})`,
  };
}
