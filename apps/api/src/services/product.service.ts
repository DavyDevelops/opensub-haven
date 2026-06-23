import type { CreateProductInput } from "@opensub-haven/shared";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/error.js";

export class ProductService {
  async create(appId: string, input: CreateProductInput) {
    return prisma.product.create({
      data: {
        appId,
        name: input.name,
        identifier: input.identifier,
        platform: input.platform,
      },
    });
  }

  async list(appId: string, platform?: string) {
    return prisma.product.findMany({
      where: {
        appId,
        ...(platform ? { platform: platform as "IOS" | "ANDROID" | "WEB" } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getById(appId: string, productId: string) {
    const product = await prisma.product.findFirst({
      where: { id: productId, appId },
    });
    if (!product) {
      throw new AppError(404, "Product not found", "NOT_FOUND");
    }
    return product;
  }
}
