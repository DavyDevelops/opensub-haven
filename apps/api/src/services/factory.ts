import {
  DefaultAppleVerifier,
  DefaultGoogleVerifier,
  E2EAppleVerifier,
  E2EGoogleVerifier,
} from "@opensub-haven/shared";
import { SubscriptionService } from "./subscription.service.js";

export function createSubscriptionService(): SubscriptionService {
  if (process.env.E2E_MOCK_STORES === "true") {
    return new SubscriptionService(new E2EAppleVerifier(), new E2EGoogleVerifier());
  }

  return new SubscriptionService(
    new DefaultAppleVerifier(),
    new DefaultGoogleVerifier(),
  );
}
