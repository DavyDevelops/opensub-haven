import type {
  AppleVerificationResult,
  AppleVerifier,
  GoogleVerificationResult,
  GoogleVerifier,
} from "./types.js";

/** Sandbox receipt token used by Maestro E2E flows and the sample app. */
export const E2E_IOS_RECEIPT = "e2e-ios-receipt-sandbox";

/** Sandbox purchase token used by Maestro E2E flows and the sample app. */
export const E2E_ANDROID_PURCHASE_TOKEN = "e2e-android-purchase-sandbox";

/** Android package name for the sample app. */
export const E2E_ANDROID_PACKAGE = "dev.opensubhaven.sample";

/** Product store identifier seeded for E2E. */
export const E2E_PRODUCT_IDENTIFIER = "com.opensubhaven.e2e.pro.monthly";

/** Fixed API key written by prisma/seed-e2e.ts */
export const E2E_API_KEY = "sk_live_e2e_opensub_haven_test";

export class E2EAppleVerifier implements AppleVerifier {
  async verify(
    receipt: string,
    productId: string,
  ): Promise<AppleVerificationResult> {
    if (receipt !== E2E_IOS_RECEIPT) {
      throw new Error("Invalid Apple receipt");
    }

    return {
      originalTransactionId: "e2e_apple_tx_001",
      productId,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    };
  }
}

export class E2EGoogleVerifier implements GoogleVerifier {
  async verify(
    purchaseToken: string,
    productId: string,
    packageName: string,
  ): Promise<GoogleVerificationResult> {
    if (
      purchaseToken !== E2E_ANDROID_PURCHASE_TOKEN ||
      packageName !== E2E_ANDROID_PACKAGE
    ) {
      throw new Error("Invalid Google purchase");
    }

    return {
      purchaseToken,
      productId,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    };
  }
}
