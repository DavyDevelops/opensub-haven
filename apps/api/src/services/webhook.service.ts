import type { CreateWebhookInput } from "@opensub-haven/shared";
import { prisma } from "../lib/prisma.js";
import { generateApiKey } from "../lib/crypto.js";
import { AppError } from "../middleware/error.js";

export class WebhookService {
  async register(appId: string, input: CreateWebhookInput) {
    return prisma.webhookEndpoint.create({
      data: {
        appId,
        url: input.url,
        secret: input.secret,
        enabled: input.enabled ?? true,
      },
    });
  }

  async list(appId: string) {
    return prisma.webhookEndpoint.findMany({
      where: { appId },
      orderBy: { createdAt: "desc" },
    });
  }

  async getEnabledEndpoints(appId: string) {
    return prisma.webhookEndpoint.findMany({
      where: { appId, enabled: true },
    });
  }
}

export class ApiKeyService {
  async list(appId: string) {
    return prisma.apiKey.findMany({
      where: { appId, revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(appId: string, name: string, planTier?: "FREE" | "PRO" | "ENTERPRISE") {
    return prisma.apiKey.create({
      data: {
        appId,
        name,
        key: generateApiKey(),
        planTier: planTier ?? "FREE",
      },
    });
  }

  async revoke(appId: string, keyId: string) {
    const key = await prisma.apiKey.findFirst({
      where: { id: keyId, appId, revokedAt: null },
    });
    if (!key) {
      throw new AppError(404, "API key not found", "NOT_FOUND");
    }
    return prisma.apiKey.update({
      where: { id: keyId },
      data: { revokedAt: new Date() },
    });
  }
}

export class UsageService {
  async getUsage(appId: string, from?: Date, to?: Date) {
    const where = {
      appId,
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    const [total, byEndpoint] = await Promise.all([
      prisma.usageRecord.count({ where }),
      prisma.usageRecord.groupBy({
        by: ["endpoint"],
        where,
        _count: { id: true },
      }),
    ]);

    return {
      total,
      byEndpoint: byEndpoint.map((row) => ({
        endpoint: row.endpoint,
        count: row._count.id,
      })),
    };
  }
}
