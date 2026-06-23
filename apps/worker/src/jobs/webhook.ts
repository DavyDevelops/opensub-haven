import {
  buildWebhookHeaders,
  getRetryDelayMs,
  MAX_WEBHOOK_ATTEMPTS,
  QUEUE_NAMES,
  resolveStatusFromExpiry,
  signWebhookPayload,
  EVENT_TYPES,
  toJobId,
} from "@opensub-haven/shared";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";

export interface DeliverWebhookJob {
  eventId: string;
  appId: string;
  attemptCount: number;
  endpointId?: string;
}

export async function processDeliverWebhook(
  job: DeliverWebhookJob,
): Promise<void> {
  const event = await prisma.event.findFirst({
    where: { id: job.eventId, appId: job.appId },
  });
  if (!event) {
    logger.warn({ eventId: job.eventId }, "Event not found for webhook delivery");
    return;
  }

  const endpoints = job.endpointId
    ? await prisma.webhookEndpoint.findMany({
        where: { id: job.endpointId, appId: job.appId, enabled: true },
      })
    : await prisma.webhookEndpoint.findMany({
        where: { appId: job.appId, enabled: true },
      });

  if (endpoints.length === 0) {
    logger.info({ appId: job.appId }, "No webhook endpoints configured");
    return;
  }

  const payload = JSON.stringify({
    id: event.id,
    type: event.type,
    createdAt: event.createdAt,
    data: event.payload,
  });

  for (const endpoint of endpoints) {
    const start = Date.now();
    let responseCode: number | null = null;
    let success = false;

    try {
      const signature = signWebhookPayload(payload, endpoint.secret);
      const response = await fetch(endpoint.url, {
        method: "POST",
        headers: buildWebhookHeaders(event.id, signature),
        body: payload,
        signal: AbortSignal.timeout(30_000),
      });
      responseCode = response.status;
      success = response.ok;
    } catch (err) {
      logger.error({ err, url: endpoint.url }, "Webhook delivery failed");
    }

    const latencyMs = Date.now() - start;

    await prisma.webhookDeliveryAttempt.create({
      data: {
        eventId: event.id,
        url: endpoint.url,
        status: success ? "SUCCESS" : "FAILED",
        attemptCount: job.attemptCount + 1,
        responseCode,
        latencyMs,
      },
    });

    if (!success) {
      const nextAttempt = job.attemptCount + 1;
      if (nextAttempt >= MAX_WEBHOOK_ATTEMPTS) {
        await prisma.webhookDLQ.create({
          data: {
            eventId: event.id,
            reason: `Max retries exceeded for ${endpoint.url}`,
            payload: event.payload as object,
          },
        });
        logger.warn({ eventId: event.id, url: endpoint.url }, "Moved to DLQ");
      } else {
        const delay = getRetryDelayMs(nextAttempt);
        if (delay !== null) {
          const { Queue } = await import("bullmq");
          const { getRedisConnection } = await import("../lib/redis.js");
          const queue = new Queue(QUEUE_NAMES.DELIVER_WEBHOOK, {
            connection: getRedisConnection(),
          });
          await queue.add(
            "deliver",
            {
              eventId: job.eventId,
              appId: job.appId,
              attemptCount: nextAttempt,
              endpointId: endpoint.id,
            },
            { delay, jobId: toJobId(event.id, endpoint.id, nextAttempt) },
          );
          await queue.close();
        }
      }
    }
  }
}

export async function processExpireSubscriptions(): Promise<void> {
  const now = new Date();
  const candidates = await prisma.subscription.findMany({
    where: {
      status: { in: ["ACTIVE", "RENEWED", "CANCELLED", "GRACE_PERIOD"] },
      expiresAt: { not: null, lte: now },
    },
    take: 100,
  });

  for (const sub of candidates) {
    const newStatus = resolveStatusFromExpiry(
      sub.status,
      sub.expiresAt,
      now,
    );

    if (newStatus === sub.status) continue;

    await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: newStatus },
    });

    const eventType =
      newStatus === "GRACE_PERIOD"
        ? EVENT_TYPES.SUBSCRIPTION_GRACE_PERIOD
        : EVENT_TYPES.SUBSCRIPTION_EXPIRED;

    const event = await prisma.event.create({
      data: {
        appId: sub.appId,
        type: eventType,
        payload: {
          subscriptionId: sub.id,
          userId: sub.userId,
          status: newStatus,
        },
      },
    });

    const { Queue } = await import("bullmq");
    const { getRedisConnection } = await import("../lib/redis.js");
    const queue = new Queue(QUEUE_NAMES.DELIVER_WEBHOOK, {
      connection: getRedisConnection(),
    });
    await queue.add(
      "deliver",
      { eventId: event.id, appId: sub.appId, attemptCount: 0 },
      { jobId: toJobId(event.id, "expire", 0) },
    );
    await queue.close();
  }
}
