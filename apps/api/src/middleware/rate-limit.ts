import type { NextFunction, Request, Response } from "express";
import {
  getRateLimitForPlan,
  getUsageWindowKey,
  isWithinRateLimit,
} from "@opensub-haven/shared";
import { getRedis } from "../lib/redis.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "./error.js";
import { asAuthRequest } from "./auth.js";

export async function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authReq = asAuthRequest(req);
  const planTier = authReq.apiKeyRecord?.planTier ?? authReq.tenant.planTier;
  const limit = getRateLimitForPlan(planTier);

  if (limit === null) {
    next();
    return;
  }

  const redis = getRedis();
  const key = getUsageWindowKey(authReq.tenant.id);
  const count = await redis.incr(key);

  if (count === 1) {
    await redis.expire(key, 86_400);
  }

  res.setHeader("X-RateLimit-Limit", String(limit));
  res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - count)));

  if (!isWithinRateLimit(planTier, count - 1)) {
    next(new AppError(429, "Rate limit exceeded", "RATE_LIMIT_EXCEEDED"));
    return;
  }

  next();
}

export async function usageTrackingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authReq = asAuthRequest(req);
  res.on("finish", () => {
    void prisma.usageRecord
      .create({
        data: {
          appId: authReq.tenant.id,
          apiKeyId: authReq.apiKeyRecord?.id,
          endpoint: req.path,
          method: req.method,
          status: res.statusCode,
        },
      })
      .catch(() => undefined);
  });
  next();
}
