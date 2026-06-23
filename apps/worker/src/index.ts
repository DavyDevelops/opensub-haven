import { Worker, Queue } from "bullmq";
import { QUEUE_NAMES } from "@opensub-haven/shared";
import { getRedisConnection } from "./lib/redis.js";
import { logger } from "./lib/logger.js";
import {
  processDeliverWebhook,
  processExpireSubscriptions,
} from "./jobs/webhook.js";
import { prisma } from "./lib/prisma.js";

export function startWorkers() {
  const connection = getRedisConnection();

  const deliverWorker = new Worker(
    QUEUE_NAMES.DELIVER_WEBHOOK,
    async (job) => {
      await processDeliverWebhook(job.data);
    },
    { connection },
  );

  const expireWorker = new Worker(
    QUEUE_NAMES.EXPIRE_SUBSCRIPTION,
    async () => {
      await processExpireSubscriptions();
    },
    { connection },
  );

  deliverWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "Webhook job failed");
  });

  expireWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "Expire job failed");
  });

  const expireQueue = new Queue(QUEUE_NAMES.EXPIRE_SUBSCRIPTION, {
    connection,
  });

  void expireQueue.add(
    "scan",
    {},
    {
      repeat: { every: 60_000 },
      jobId: "expire-subscription-scan",
    },
  );

  logger.info("Workers started");

  return {
    deliverWorker,
    expireWorker,
    async close() {
      await deliverWorker.close();
      await expireWorker.close();
      await expireQueue.close();
      await prisma.$disconnect();
    },
  };
}

const workers = startWorkers();

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down workers");
  await workers.close();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
