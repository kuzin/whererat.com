import { describe, expect, it } from "vitest";
import { hasCoarseLanguage } from "@/lib/coarse-language";

describe("hasCoarseLanguage", () => {
  it.each(["What the FUCK", "motherfucking rats", "utter bullshit", "f**k this", "sh*t film", "s**t", "a b*tch"])(
    "catches %s",
    (text) => expect(hasCoarseLanguage(text)).toBe(true),
  );

  it.each([
    "Damn good, crap ending",
    "Shiitake and shitake mushrooms",
    "Scunthorpe",
    "Moby Dick by Hancock",
    "A spicy homage, classic and assured",
    "**Fantastic** and *sharp* writing",
    "It niggles, but a despicable villain",
    "Fire-retardant suits",
  ])("lets %s through", (text) => expect(hasCoarseLanguage(text)).toBe(false));
});
