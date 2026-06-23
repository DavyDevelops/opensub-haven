export const SUBSCRIPTION_STATUSES = [
  "PENDING",
  "ACTIVE",
  "RENEWED",
  "CANCELLED",
  "EXPIRED",
  "GRACE_PERIOD",
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const PLATFORMS = ["IOS", "ANDROID", "WEB"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLAN_TIERS = ["FREE", "PRO", "ENTERPRISE"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const EVENT_TYPES = {
  SUBSCRIPTION_CREATED: "subscription.created",
  SUBSCRIPTION_ACTIVATED: "subscription.activated",
  SUBSCRIPTION_RENEWED: "subscription.renewed",
  SUBSCRIPTION_CANCELLED: "subscription.cancelled",
  SUBSCRIPTION_EXPIRED: "subscription.expired",
  SUBSCRIPTION_GRACE_PERIOD: "subscription.grace_period",
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

export const QUEUE_NAMES = {
  DELIVER_WEBHOOK: "deliver_webhook",
  RETRY_WEBHOOK: "retry_webhook",
  EXPIRE_SUBSCRIPTION: "expire_subscription",
} as const;

export const WEBHOOK_RETRY_DELAYS_MS = [
  0,
  30_000,
  120_000,
  600_000,
  3_600_000,
  21_600_000,
  86_400_000,
] as const;

export const MAX_WEBHOOK_ATTEMPTS = WEBHOOK_RETRY_DELAYS_MS.length;

export const RATE_LIMITS: Record<PlanTier, number | null> = {
  FREE: 1000,
  PRO: 100_000,
  ENTERPRISE: null,
};

export const API_KEY_HEADER = "x-api-key";
export const WEBHOOK_EVENT_ID_HEADER = "X-Subtrack-Event-ID";
export const WEBHOOK_SIGNATURE_HEADER = "X-Subtrack-Signature";
