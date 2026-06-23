import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("bullmq", () => ({
  Queue: vi.fn().mockImplementation(() => ({
    add: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  })),
}));

import { prisma } from "../../lib/prisma.js";
import { processDeliverWebhook } from "../webhook.js";

vi.mock("../../lib/prisma.js", () => ({
  prisma: {
    event: { findFirst: vi.fn() },
    webhookEndpoint: { findMany: vi.fn() },
    webhookDeliveryAttempt: { create: vi.fn() },
    webhookDLQ: { create: vi.fn() },
  },
}));

describe("deliver webhook job", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("records successful delivery", async () => {
    vi.mocked(prisma.event.findFirst).mockResolvedValue({
      id: "evt_1",
      appId: "app_1",
      type: "subscription.created",
      payload: { subscriptionId: "sub_1" },
      createdAt: new Date(),
    } as never);

    vi.mocked(prisma.webhookEndpoint.findMany).mockResolvedValue([
      {
        id: "wh_1",
        appId: "app_1",
        url: "https://example.com/hook",
        secret: "secret-key-at-least-16-chars",
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as never);

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    }) as never;

    await processDeliverWebhook({
      eventId: "evt_1",
      appId: "app_1",
      attemptCount: 0,
    });

    expect(prisma.webhookDeliveryAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "SUCCESS", responseCode: 200 }),
      }),
    );
  });

  it("schedules retry on failure", async () => {
    vi.mocked(prisma.event.findFirst).mockResolvedValue({
      id: "evt_2",
      appId: "app_1",
      type: "subscription.created",
      payload: {},
      createdAt: new Date(),
    } as never);

    vi.mocked(prisma.webhookEndpoint.findMany).mockResolvedValue([
      {
        id: "wh_1",
        appId: "app_1",
        url: "https://example.com/hook",
        secret: "secret-key-at-least-16-chars",
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as never);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }) as never;

    await processDeliverWebhook({
      eventId: "evt_2",
      appId: "app_1",
      attemptCount: 0,
    });

    expect(prisma.webhookDeliveryAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FAILED" }),
      }),
    );
  });
});
