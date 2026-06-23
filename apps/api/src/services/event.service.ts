import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { deliverWebhookQueue } from "../lib/queues.js";
import { toJobId } from "@opensub-haven/shared";
import { AppError } from "../middleware/error.js";

export class EventService {
  async create(appId: string, type: string, payload: Record<string, unknown>) {
    return prisma.event.create({
      data: {
        appId,
        type,
        payload: payload as Prisma.InputJsonValue,
      },
    });
  }

  async getById(appId: string, eventId: string) {
    const event = await prisma.event.findFirst({
      where: { id: eventId, appId },
    });
    if (!event) {
      throw new AppError(404, "Event not found", "NOT_FOUND");
    }
    return event;
  }

  async replay(appId: string, eventId: string) {
    const event = await this.getById(appId, eventId);
    await deliverWebhookQueue().add(
      "deliver",
      { eventId: event.id, appId, attemptCount: 0 },
      { jobId: toJobId(event.id, "replay", Date.now()) },
    );
    return { eventId: event.id, status: "queued" };
  }
}
