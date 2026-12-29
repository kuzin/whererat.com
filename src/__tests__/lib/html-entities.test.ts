import { describe, expect, it } from "vitest";
import { decodeEntities } from "@/lib/html-entities";

describe("decodeEntities", () => {
  it("decodes named and numeric entities", () => {
    expect(decodeEntities("Dylan O&apos;Brien, Tom &amp; Jerry, Zo&#xeb;, &#8217;")).toBe("Dylan O'Brien, Tom & Jerry, Zoë, ’");
  });
  it("leaves plain text, bare ampersands and unknown entities alone", () => {
    expect(decodeEntities("R&D & sons &bogus;")).toBe("R&D & sons &bogus;");
  });
});
