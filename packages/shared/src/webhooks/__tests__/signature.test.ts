import { describe, expect, it } from "vitest";
import {
  getRetryDelayMs,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../signature.js";

describe("webhook signature", () => {
  it("signs and verifies payloads", () => {
    const payload = JSON.stringify({ type: "subscription.activated" });
    const secret = "test-secret-key";
    const sig = signWebhookPayload(payload, secret);
    expect(verifyWebhookSignature(payload, secret, sig)).toBe(true);
    expect(verifyWebhookSignature(payload, secret, "bad")).toBe(false);
  });

  it("returns retry delays per attempt", () => {
    expect(getRetryDelayMs(0)).toBe(0);
    expect(getRetryDelayMs(1)).toBe(30_000);
    expect(getRetryDelayMs(6)).toBe(86_400_000);
    expect(getRetryDelayMs(7)).toBeNull();
  });
});
