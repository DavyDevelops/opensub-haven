import type { PlanTier } from "../constants.js";
import { RATE_LIMITS } from "../constants.js";

export function getRateLimitForPlan(planTier: PlanTier): number | null {
  return RATE_LIMITS[planTier];
}

export function isWithinRateLimit(
  planTier: PlanTier,
  currentCount: number,
): boolean {
  const limit = getRateLimitForPlan(planTier);
  if (limit === null) return true;
  return currentCount < limit;
}

export function getUsageWindowKey(appId: string, date: Date = new Date()): string {
  const day = date.toISOString().slice(0, 10);
  return `usage:${appId}:${day}`;
}
