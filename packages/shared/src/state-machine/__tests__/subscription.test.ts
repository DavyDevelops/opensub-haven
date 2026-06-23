import { describe, expect, it } from "vitest";
import {
  canTransition,
  InvalidStateTransitionError,
  resolveStatusFromExpiry,
  transition,
} from "../subscription.js";

describe("subscription state machine", () => {
  it("allows valid transitions", () => {
    expect(canTransition("PENDING", "ACTIVE")).toBe(true);
    expect(canTransition("ACTIVE", "RENEWED")).toBe(true);
    expect(canTransition("ACTIVE", "GRACE_PERIOD")).toBe(true);
    expect(transition("PENDING", "ACTIVE")).toBe("ACTIVE");
  });

  it("rejects invalid transitions", () => {
    expect(canTransition("PENDING", "RENEWED")).toBe(false);
    expect(() => transition("PENDING", "RENEWED")).toThrow(
      InvalidStateTransitionError,
    );
  });

  it("allows idempotent same-state transitions", () => {
    expect(canTransition("ACTIVE", "ACTIVE")).toBe(true);
    expect(transition("ACTIVE", "ACTIVE")).toBe("ACTIVE");
  });

  it("resolves expiry to grace period then expired", () => {
    const expired = new Date("2024-01-01");
    const nowGrace = new Date("2024-01-02");
    const nowExpired = new Date("2024-01-10");

    expect(resolveStatusFromExpiry("ACTIVE", expired, nowGrace)).toBe(
      "GRACE_PERIOD",
    );
    expect(resolveStatusFromExpiry("ACTIVE", expired, nowExpired)).toBe(
      "EXPIRED",
    );
  });
});
