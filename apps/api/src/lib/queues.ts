import { Queue } from "bullmq";
import { QUEUE_NAMES } from "@opensub-haven/shared";
import { getRedisConnection } from "./redis.js";

const queues = new Map<string, Queue>();

export function getQueue(name: string): Queue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, { connection: getRedisConnection() });
    queues.set(name, queue);
  }
  return queue;
}

export const deliverWebhookQueue = () => getQueue(QUEUE_NAMES.DELIVER_WEBHOOK);
export const expireSubscriptionQueue = () =>
  getQueue(QUEUE_NAMES.EXPIRE_SUBSCRIPTION);

export async function closeQueues(): Promise<void> {
  await Promise.all([...queues.values()].map((q) => q.close()));
  queues.clear();
}
