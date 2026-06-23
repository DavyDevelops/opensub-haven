import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/error.js";

export class UserService {
  async create(
    appId: string,
    input: { externalId?: string; email?: string },
  ) {
    return prisma.user.create({
      data: {
        appId,
        externalId: input.externalId,
        email: input.email,
      },
    });
  }

  async getById(appId: string, userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, appId },
    });
    if (!user) {
      throw new AppError(404, "User not found", "NOT_FOUND");
    }
    return user;
  }
}
