import { describe, expect, it } from "vitest";
import {
  E2E_IOS_RECEIPT,
  E2E_ANDROID_PURCHASE_TOKEN,
  E2EGoogleVerifier,
  E2EAppleVerifier,
  E2E_ANDROID_PACKAGE,
  E2E_PRODUCT_IDENTIFIER,
} from "../e2e-verifiers.js";

describe("E2E verifiers", () => {
  it("accepts sandbox iOS receipt", async () => {
    const verifier = new E2EAppleVerifier();
    const result = await verifier.verify(
      E2E_IOS_RECEIPT,
      E2E_PRODUCT_IDENTIFIER,
    );
    expect(result.isActive).toBe(true);
    expect(result.originalTransactionId).toBe("e2e_apple_tx_001");
  });

  it("accepts sandbox Google purchase", async () => {
    const verifier = new E2EGoogleVerifier();
    const result = await verifier.verify(
      E2E_ANDROID_PURCHASE_TOKEN,
      E2E_PRODUCT_IDENTIFIER,
      E2E_ANDROID_PACKAGE,
    );
    expect(result.isActive).toBe(true);
  });

  it("rejects unknown tokens", async () => {
    const apple = new E2EAppleVerifier();
    await expect(apple.verify("bad", E2E_PRODUCT_IDENTIFIER)).rejects.toThrow();
  });
});
