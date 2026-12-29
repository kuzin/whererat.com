import { describe, expect, it } from "vitest";
import { describeTitle } from "@/lib/title-share";
import type { Movie } from "@/lib/whererat";

const movie = { title: "Ratatouille", releaseYear: 2007 } as Movie;

describe("describeTitle", () => {
  it("counts sightings and leaves the site name to the layout's title template", () => {
    const share = describeTitle(movie, [{ rodentTypes: ["rat"] }, {}]);
    expect(share.title).toBe("Ratatouille (2007) — Rat Sightings");
    expect(share.countLabel).toBe("2 rat sightings");
    expect(share.description).toContain("See where rats appear in Ratatouille.");
  });

  it("uses the right singular noun", () => {
    expect(describeTitle(movie, [{ rodentTypes: ["mouse"] }]).countLabel).toBe("1 mouse sighting");
  });

  it("invites a submission when there are none", () => {
    const share = describeTitle(movie, []);
    expect(share.countLabel).toBe("No sightings yet");
    expect(share.description).toContain("Nobody has logged one yet");
  });
});
