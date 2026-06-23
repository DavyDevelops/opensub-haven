import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import {
  MockAppleVerifier,
  MockGoogleVerifier,
} from "@opensub-haven/shared";
import { createApp } from "../../app.js";
import {
  getTestPrisma,
  setupTestEnvironment,
  teardownTestEnvironment,
  isIntegrationSkipError,
} from "../../test/setup.js";
import { SubscriptionService } from "../../services/subscription.service.js";

describe("API integration", () => {
  let ready = false;

  beforeAll(async () => {
    try {
      await setupTestEnvironment();
      ready = true;
    } catch (err) {
      if (!isIntegrationSkipError(err)) throw err;
      console.warn(String(err));
    }
  }, 120_000);

  afterAll(async () => {
    if (ready) {
      await teardownTestEnvironment();
    }
  });

  beforeEach(async () => {
    if (!ready) return;
    const prisma = getTestPrisma();
    await prisma.webhookDLQ.deleteMany();
    await prisma.webhookDeliveryAttempt.deleteMany();
    await prisma.event.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await prisma.webhookEndpoint.deleteMany();
    await prisma.apiKey.deleteMany();
    await prisma.usageRecord.deleteMany();
    await prisma.app.deleteMany();
  });

  it("creates app and enforces multi-tenant isolation", async (ctx) => {
    if (!ready) ctx.skip();
    const app = createApp();

    const appARes = await request(app).post("/v1/apps").send({ name: "App A" });
    expect(appARes.status).toBe(201);
    const appA = appARes.body.data;

    const appBRes = await request(app).post("/v1/apps").send({ name: "App B" });
    const appB = appBRes.body.data;

    const userRes = await request(app)
      .post("/v1/users")
      .set("x-api-key", appA.apiKey)
      .send({ externalId: "user-1" });
    expect(userRes.status).toBe(201);
    const user = userRes.body.data;

    const forbidden = await request(app)
      .get(`/v1/subscriptions/${user.id}`)
      .set("x-api-key", appB.apiKey);
    expect(forbidden.status).toBe(404);

    const allowed = await request(app)
      .get(`/v1/subscriptions/${user.id}`)
      .set("x-api-key", appA.apiKey);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data).toEqual([]);
  });

  it("verifies apple receipt with mock verifier", async (ctx) => {
    if (!ready) ctx.skip();
    const prisma = getTestPrisma();
    const app = createApp();

    const appRes = await request(app).post("/v1/apps").send({ name: "iOS App" });
    const createdApp = appRes.body.data;

    const user = await prisma.user.create({
      data: { appId: createdApp.id, externalId: "ios-user" },
    });

    const product = await prisma.product.create({
      data: {
        appId: createdApp.id,
        name: "Pro",
        identifier: "com.test.pro",
        platform: "IOS",
      },
    });

    const appleVerifier = new MockAppleVerifier();
    appleVerifier.setResult("receipt-abc", "com.test.pro", {
      originalTransactionId: "tx_123",
      productId: "com.test.pro",
      expiresAt: new Date(Date.now() + 86_400_000),
      isActive: true,
    });

    const service = new SubscriptionService(appleVerifier, new MockGoogleVerifier());
    const subscription = await service.verifyApple(createdApp.id, {
      userId: user.id,
      productId: product.id,
      receipt: "receipt-abc",
    });

    expect(subscription.status).toBe("ACTIVE");
    expect(subscription.originalTxId).toBe("tx_123");

    const events = await prisma.event.findMany({
      where: { appId: createdApp.id },
    });
    expect(events.length).toBeGreaterThan(0);
  });

  it("registers webhooks and manages API keys", async (ctx) => {
    if (!ready) ctx.skip();
    const app = createApp();
    const appRes = await request(app).post("/v1/apps").send({ name: "Hooks App" });
    const createdApp = appRes.body.data;
    const apiKey = createdApp.apiKey;

    const webhookRes = await request(app)
      .post("/v1/webhooks")
      .set("x-api-key", apiKey)
      .send({
        url: "https://example.com/hook",
        secret: "super-secret-webhook-key-123",
      });
    expect(webhookRes.status).toBe(201);

    const keyRes = await request(app)
      .post("/v1/keys")
      .set("x-api-key", apiKey)
      .send({ name: "Secondary Key", planTier: "PRO" });
    expect(keyRes.status).toBe(201);
    expect(keyRes.body.data.key).toMatch(/^sk_live_/);

    const usageRes = await request(app)
      .get("/v1/usage")
      .set("x-api-key", apiKey);
    expect(usageRes.status).toBe(200);
    expect(usageRes.body.data.total).toBeGreaterThanOrEqual(0);
  });
});
