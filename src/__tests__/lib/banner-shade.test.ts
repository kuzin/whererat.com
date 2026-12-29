import { describe, expect, it } from "vitest";
import { bannerShade } from "@/lib/banner-shade";

const hueOf = (shade: string) => Number(shade.match(/(\d+)\)$/)![1]);

describe("bannerShade", () => {
  it("turns yellow into amber, never olive", () => {
    for (const yellow of ["#f2e205", "#c9b83a", "#8a7f1e"]) {
      expect(hueOf(bannerShade(yellow).to)).toBe(58);
    }
  });

  it("keeps the hue of blues and reds", () => {
    expect(hueOf(bannerShade("#1d4ed8").to)).toBeGreaterThan(250);
    expect(hueOf(bannerShade("#1d4ed8").to)).toBeLessThan(275);
    expect(hueOf(bannerShade("#b91c1c").to)).toBeLessThan(40);
  });

  it("leaves greys grey", () => {
    expect(bannerShade("#808080").to).toMatch(/^oklch\(0\.45 0\.000 /);
  });

  it("falls back to the brand color, and never echoes what it was given", () => {
    expect(bannerShade(undefined)).toEqual(bannerShade("#c2410c"));
    expect(bannerShade("red;} body{display:none")).toEqual(bannerShade(undefined));
  });
});
