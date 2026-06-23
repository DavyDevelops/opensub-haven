import type { App, PlanTier } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { API_KEY_HEADER } from "@opensub-haven/shared";
import { prisma } from "../lib/prisma.js";
import { AppError } from "./error.js";

export interface AuthenticatedRequest extends Request {
  tenant: App;
  apiKeyRecord?: {
    id: string;
    planTier: PlanTier;
  };
}

export function asAuthRequest(req: Request): AuthenticatedRequest {
  return req as unknown as AuthenticatedRequest;
}

export async function apiKeyAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const apiKey = req.header(API_KEY_HEADER);
  if (!apiKey) {
    next(new AppError(401, "Missing API key", "UNAUTHORIZED"));
    return;
  }

  const app = await prisma.app.findUnique({ where: { apiKey } });
  if (app) {
    asAuthRequest(req).tenant = app;
    next();
    return;
  }

  const subKey = await prisma.apiKey.findFirst({
    where: { key: apiKey, revokedAt: null },
    include: { app: true },
  });

  if (!subKey) {
    next(new AppError(401, "Invalid API key", "UNAUTHORIZED"));
    return;
  }

  const authReq = asAuthRequest(req);
  authReq.tenant = subKey.app;
  authReq.apiKeyRecord = {
    id: subKey.id,
    planTier: subKey.planTier,
  };
  next();
}

export function requireAppOwnership(appId: string, req: AuthenticatedRequest) {
  if (req.tenant.id !== appId) {
    throw new AppError(403, "Access denied", "FORBIDDEN");
  }
}
