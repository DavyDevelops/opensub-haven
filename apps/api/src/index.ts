import { createApp } from "./app.js";
import { prisma } from "./lib/prisma.js";
import { disconnectRedis } from "./lib/redis.js";
import { closeQueues } from "./lib/queues.js";
import { logger } from "./lib/logger.js";

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

const server = app.listen(port, () => {
  logger.info({ port }, "API server started");
});

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down");
  server.close();
  await closeQueues();
  await disconnectRedis();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
