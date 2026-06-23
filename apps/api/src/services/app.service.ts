import type { PlanTier } from "@prisma/client";
import type { CreateAppInput } from "@opensub-haven/shared";
import { prisma } from "../lib/prisma.js";
import { generateApiKey } from "../lib/crypto.js";
import { AppError } from "../middleware/error.js";

export class AppService {
  async create(input: CreateAppInput) {
    return prisma.app.create({
      data: {
        name: input.name,
        apiKey: generateApiKey(),
        planTier: input.planTier ?? "FREE",
      },
    });
  }

  async getById(id: string) {
    const app = await prisma.app.findUnique({ where: { id } });
    if (!app) {
      throw new AppError(404, "App not found", "NOT_FOUND");
    }
    return app;
  }

  async updatePlanTier(appId: string, planTier: PlanTier) {
    return prisma.app.update({
      where: { id: appId },
      data: { planTier },
    });
  }
}
