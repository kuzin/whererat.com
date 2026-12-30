import { describe, expect, it } from "vitest";
import { getRatPresenceScale } from "@/lib/whererat";

describe("getRatPresenceScale", () => {
  it("speaks of rats unless told otherwise", () => {
    expect(getRatPresenceScale(1).sublabel).toBe("A solitary rat. Brave.");
    expect(getRatPresenceScale(30).caption).toBe("Rat Swarm");
  });

  it("names the rodent it is given", () => {
    expect(getRatPresenceScale(1, "Mouse").sublabel).toBe("A solitary mouse. Brave.");
    expect(getRatPresenceScale(30, "Beaver").caption).toBe("Beaver Swarm");
    expect(getRatPresenceScale(100, "Rodent").caption).toBe("Rodent apocalypse");
  });
});
