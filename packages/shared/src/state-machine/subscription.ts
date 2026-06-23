import type { SubscriptionStatus } from "../constants.js";

const VALID_TRANSITIONS: Record<SubscriptionStatus, SubscriptionStatus[]> = {
  PENDING: ["ACTIVE", "EXPIRED"],
  ACTIVE: ["RENEWED", "CANCELLED", "EXPIRED", "GRACE_PERIOD"],
  RENEWED: ["RENEWED", "CANCELLED", "EXPIRED", "GRACE_PERIOD", "ACTIVE"],
  CANCELLED: ["EXPIRED", "ACTIVE"],
  EXPIRED: ["ACTIVE"],
  GRACE_PERIOD: ["ACTIVE", "EXPIRED", "CANCELLED"],
};

export class InvalidStateTransitionError extends Error {
  constructor(
    public readonly from: SubscriptionStatus,
    public readonly to: SubscriptionStatus,
  ) {
    super(`Invalid subscription state transition: ${from} -> ${to}`);
    this.name = "InvalidStateTransitionError";
  }
}

export function canTransition(
  from: SubscriptionStatus,
  to: SubscriptionStatus,
): boolean {
  if (from === to) return true;
  return VALID_TRANSITIONS[from].includes(to);
}

export function transition(
  from: SubscriptionStatus,
  to: SubscriptionStatus,
): SubscriptionStatus {
  if (!canTransition(from, to)) {
    throw new InvalidStateTransitionError(from, to);
  }
  return to;
}

export function resolveStatusFromExpiry(
  current: SubscriptionStatus,
  expiresAt: Date | null,
  now: Date = new Date(),
  gracePeriodMs = 3 * 24 * 60 * 60 * 1000,
): SubscriptionStatus {
  if (!expiresAt) return current;

  if (expiresAt > now) {
    if (current === "PENDING") return "ACTIVE";
    if (current === "GRACE_PERIOD") return "ACTIVE";
    return current === "EXPIRED" ? "ACTIVE" : current;
  }

  const graceEnd = new Date(expiresAt.getTime() + gracePeriodMs);
  if (now <= graceEnd && ["ACTIVE", "RENEWED", "CANCELLED"].includes(current)) {
    return "GRACE_PERIOD";
  }

  return "EXPIRED";
}
