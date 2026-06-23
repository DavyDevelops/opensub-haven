import { createHmac, timingSafeEqual } from "crypto";
import {
  MAX_WEBHOOK_ATTEMPTS,
  WEBHOOK_RETRY_DELAYS_MS,
  WEBHOOK_SIGNATURE_HEADER,
} from "../constants.js";

export function signWebhookPayload(
  payload: string,
  secret: string,
): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  secret: string,
  signature: string | undefined,
): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(payload, secret);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return timingSafeEqual(sigBuf, expBuf);
}

export function buildWebhookHeaders(
  eventId: string,
  signature: string,
): Record<string, string> {
  return {
    "Content-Type": "application/json",
    [WEBHOOK_SIGNATURE_HEADER]: signature,
    "X-Subtrack-Event-ID": eventId,
  };
}

export function getRetryDelayMs(attemptCount: number): number | null {
  if (attemptCount >= MAX_WEBHOOK_ATTEMPTS) return null;
  return WEBHOOK_RETRY_DELAYS_MS[attemptCount] ?? null;
}
