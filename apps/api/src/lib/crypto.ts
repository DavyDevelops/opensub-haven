import { randomBytes } from "crypto";

export function generateApiKey(): string {
  return `sk_live_${randomBytes(24).toString("hex")}`;
}

export function generateWebhookSecret(): string {
  return randomBytes(32).toString("hex");
}
