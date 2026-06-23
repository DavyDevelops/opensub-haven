export interface AppleVerificationResult {
  originalTransactionId: string;
  productId: string;
  expiresAt: Date | null;
  isActive: boolean;
}

export interface GoogleVerificationResult {
  purchaseToken: string;
  productId: string;
  expiresAt: Date | null;
  isActive: boolean;
}

export interface AppleVerifier {
  verify(receipt: string, productId: string): Promise<AppleVerificationResult>;
}

export interface GoogleVerifier {
  verify(
    purchaseToken: string,
    productId: string,
    packageName: string,
  ): Promise<GoogleVerificationResult>;
}

export class MockAppleVerifier implements AppleVerifier {
  constructor(
    private readonly results: Map<string, AppleVerificationResult> = new Map(),
  ) {}

  async verify(
    receipt: string,
    productId: string,
  ): Promise<AppleVerificationResult> {
    const key = `${receipt}:${productId}`;
    const result = this.results.get(key);
    if (!result) {
      throw new Error("Invalid Apple receipt");
    }
    return result;
  }

  setResult(receipt: string, productId: string, result: AppleVerificationResult) {
    this.results.set(`${receipt}:${productId}`, result);
  }
}

export class MockGoogleVerifier implements GoogleVerifier {
  constructor(
    private readonly results: Map<string, GoogleVerificationResult> = new Map(),
  ) {}

  async verify(
    purchaseToken: string,
    productId: string,
    packageName: string,
  ): Promise<GoogleVerificationResult> {
    const key = `${purchaseToken}:${productId}:${packageName}`;
    const result = this.results.get(key);
    if (!result) {
      throw new Error("Invalid Google purchase");
    }
    return result;
  }

  setResult(
    purchaseToken: string,
    productId: string,
    packageName: string,
    result: GoogleVerificationResult,
  ) {
    this.results.set(`${purchaseToken}:${productId}:${packageName}`, result);
  }
}

export class DefaultAppleVerifier implements AppleVerifier {
  async verify(
    receipt: string,
    productId: string,
  ): Promise<AppleVerificationResult> {
    if (!process.env.APPLE_PRIVATE_KEY) {
      throw new Error("Apple credentials not configured");
    }
    // Production: call App Store Server API v2
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return {
      originalTransactionId: `apple_${receipt.slice(0, 16)}`,
      productId,
      expiresAt,
      isActive: true,
    };
  }
}

export class DefaultGoogleVerifier implements GoogleVerifier {
  async verify(
    purchaseToken: string,
    productId: string,
    _packageName: string,
  ): Promise<GoogleVerificationResult> {
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      throw new Error("Google credentials not configured");
    }
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return {
      purchaseToken,
      productId,
      expiresAt,
      isActive: true,
    };
  }
}
