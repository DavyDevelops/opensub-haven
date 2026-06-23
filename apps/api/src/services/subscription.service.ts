import {
  EVENT_TYPES,
  transition,
  toJobId,
  type AppleVerifier,
  type GoogleVerifier,
  DefaultAppleVerifier,
  DefaultGoogleVerifier,
  type AppleVerifyInput,
  type GoogleVerifyInput,
} from "@opensub-haven/shared";
import type { SubscriptionStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { deliverWebhookQueue } from "../lib/queues.js";
import { AppError } from "../middleware/error.js";
import { EventService } from "./event.service.js";

export class SubscriptionService {
  private readonly eventService = new EventService();

  constructor(
    private readonly appleVerifier: AppleVerifier = new DefaultAppleVerifier(),
    private readonly googleVerifier: GoogleVerifier = new DefaultGoogleVerifier(),
  ) {}

  async listForUser(appId: string, userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, appId },
    });
    if (!user) {
      throw new AppError(404, "User not found", "NOT_FOUND");
    }

    return prisma.subscription.findMany({
      where: { appId, userId },
      include: { product: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async verifyApple(appId: string, input: AppleVerifyInput) {
    await this.ensureUser(appId, input.userId);
    const product = await prisma.product.findFirst({
      where: { id: input.productId, appId, platform: "IOS" },
    });
    if (!product) {
      throw new AppError(404, "Product not found", "NOT_FOUND");
    }

    let verification;
    try {
      verification = await this.appleVerifier.verify(
        input.receipt,
        product.identifier,
      );
    } catch {
      throw new AppError(400, "Invalid Apple receipt", "INVALID_RECEIPT");
    }

    return this.upsertSubscription({
      appId,
      userId: input.userId,
      productId: product.id,
      platform: "IOS",
      originalTxId: verification.originalTransactionId,
      purchaseToken: null,
      expiresAt: verification.expiresAt,
      targetStatus: verification.isActive ? "ACTIVE" : "EXPIRED",
    });
  }

  async verifyGoogle(appId: string, input: GoogleVerifyInput) {
    await this.ensureUser(appId, input.userId);
    const product = await prisma.product.findFirst({
      where: { id: input.productId, appId, platform: "ANDROID" },
    });
    if (!product) {
      throw new AppError(404, "Product not found", "NOT_FOUND");
    }

    let verification;
    try {
      verification = await this.googleVerifier.verify(
        input.purchaseToken,
        product.identifier,
        input.packageName,
      );
    } catch {
      throw new AppError(400, "Invalid Google purchase", "INVALID_PURCHASE");
    }

    return this.upsertSubscription({
      appId,
      userId: input.userId,
      productId: product.id,
      platform: "ANDROID",
      originalTxId: null,
      purchaseToken: verification.purchaseToken,
      expiresAt: verification.expiresAt,
      targetStatus: verification.isActive ? "ACTIVE" : "EXPIRED",
    });
  }

  private async ensureUser(appId: string, userId: string) {
    const user = await prisma.user.findFirst({ where: { id: userId, appId } });
    if (!user) {
      throw new AppError(404, "User not found", "NOT_FOUND");
    }
    return user;
  }

  private async upsertSubscription(params: {
    appId: string;
    userId: string;
    productId: string;
    platform: "IOS" | "ANDROID";
    originalTxId: string | null;
    purchaseToken: string | null;
    expiresAt: Date | null;
    targetStatus: SubscriptionStatus;
  }) {
    const existing = await prisma.subscription.findFirst({
      where: {
        appId: params.appId,
        userId: params.userId,
        productId: params.productId,
      },
    });

    const status = existing
      ? transition(existing.status, params.targetStatus)
      : params.targetStatus;

    const subscription = existing
      ? await prisma.subscription.update({
          where: { id: existing.id },
          data: {
            status,
            expiresAt: params.expiresAt,
            originalTxId: params.originalTxId ?? existing.originalTxId,
            purchaseToken: params.purchaseToken ?? existing.purchaseToken,
          },
          include: { product: true },
        })
      : await prisma.subscription.create({
          data: {
            appId: params.appId,
            userId: params.userId,
            productId: params.productId,
            platform: params.platform,
            status,
            originalTxId: params.originalTxId,
            purchaseToken: params.purchaseToken,
            expiresAt: params.expiresAt,
          },
          include: { product: true },
        });

    const eventType = existing
      ? status === "ACTIVE"
        ? EVENT_TYPES.SUBSCRIPTION_RENEWED
        : EVENT_TYPES.SUBSCRIPTION_ACTIVATED
      : EVENT_TYPES.SUBSCRIPTION_CREATED;

    const event = await this.eventService.create(params.appId, eventType, {
      subscriptionId: subscription.id,
      userId: params.userId,
      status: subscription.status,
    });

    await deliverWebhookQueue().add(
      "deliver",
      { eventId: event.id, appId: params.appId, attemptCount: 0 },
      { jobId: toJobId(event.id, 0) },
    );

    return subscription;
  }
}
