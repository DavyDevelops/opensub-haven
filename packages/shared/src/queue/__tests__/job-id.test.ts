import { describe, expect, it } from "vitest";
import { toJobId } from "../job-id.js";

describe("toJobId", () => {
  it("joins parts without colons", () => {
    expect(toJobId("evt_123", 0)).toBe("evt_123-0");
    expect(toJobId("evt_123", "replay", 12345)).toBe("evt_123-replay-12345");
  });
});
