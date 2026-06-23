import { describe, expect, it } from "vitest";
import {
  signWebhookPayload,
  verifyWebhookSignature,
  getRetryDelayMs,
  isWithinRateLimit,
} from "@opensub-haven/shared";

describe("rate limiting", () => {
  it("blocks free tier at limit", () => {
    expect(isWithinRateLimit("FREE", 999)).toBe(true);
    expect(isWithinRateLimit("FREE", 1000)).toBe(false);
  });

  it("allows enterprise unlimited", () => {
    expect(isWithinRateLimit("ENTERPRISE", 1_000_000)).toBe(true);
  });
});

describe("webhook contract", () => {
  it("verifies signed payloads", () => {
    const body = JSON.stringify({ id: "evt_1", type: "subscription.created" });
    const secret = "whsec_test";
    const sig = signWebhookPayload(body, secret);
    expect(verifyWebhookSignature(body, secret, sig)).toBe(true);
  });

  it("follows retry schedule", () => {
    expect(getRetryDelayMs(0)).toBe(0);
    expect(getRetryDelayMs(6)).toBe(86_400_000);
    expect(getRetryDelayMs(7)).toBeNull();
  });
});
