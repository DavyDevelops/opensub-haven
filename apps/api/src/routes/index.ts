import { Router } from "express";
import {
  appleVerifySchema,
  googleVerifySchema,
  createWebhookSchema,
  replayWebhookSchema,
  createApiKeySchema,
  deleteApiKeySchema,
  getUsageSchema,
} from "@opensub-haven/shared";
import { createSubscriptionService } from "../services/factory.js";
import {
  WebhookService,
  ApiKeyService,
  UsageService,
} from "../services/webhook.service.js";
import { EventService } from "../services/event.service.js";
import { validate } from "../middleware/error.js";
import { asAuthRequest } from "../middleware/auth.js";

const router = Router();
const subscriptionService = createSubscriptionService();
const webhookService = new WebhookService();
const apiKeyService = new ApiKeyService();
const usageService = new UsageService();
const eventService = new EventService();

const appleRouter = Router();
appleRouter.post("/verify", validate(appleVerifySchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const subscription = await subscriptionService.verifyApple(
      authReq.tenant.id,
      req.body,
    );
    res.json({ data: subscription });
  } catch (err) {
    next(err);
  }
});

const googleRouter = Router();
googleRouter.post("/verify", validate(googleVerifySchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const subscription = await subscriptionService.verifyGoogle(
      authReq.tenant.id,
      req.body,
    );
    res.json({ data: subscription });
  } catch (err) {
    next(err);
  }
});

const webhooksRouter = Router();
webhooksRouter.post("/", validate(createWebhookSchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const endpoint = await webhookService.register(authReq.tenant.id, req.body);
    res.status(201).json({ data: endpoint });
  } catch (err) {
    next(err);
  }
});

webhooksRouter.get("/", async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const endpoints = await webhookService.list(authReq.tenant.id);
    res.json({ data: endpoints });
  } catch (err) {
    next(err);
  }
});

webhooksRouter.post(
  "/events/:id/replay",
  validate(replayWebhookSchema),
  async (req, res, next) => {
    try {
      const authReq = asAuthRequest(req);
      const result = await eventService.replay(authReq.tenant.id, String(req.params.id));
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  },
);

const keysRouter = Router();
keysRouter.get("/", async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const keys = await apiKeyService.list(authReq.tenant.id);
    res.json({ data: keys });
  } catch (err) {
    next(err);
  }
});

keysRouter.post("/", validate(createApiKeySchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const key = await apiKeyService.create(
      authReq.tenant.id,
      req.body.name,
      req.body.planTier,
    );
    res.status(201).json({ data: key });
  } catch (err) {
    next(err);
  }
});

keysRouter.delete(
  "/:id",
  validate(deleteApiKeySchema),
  async (req, res, next) => {
    try {
      const authReq = asAuthRequest(req);
      const key = await apiKeyService.revoke(authReq.tenant.id, String(req.params.id));
      res.json({ data: key });
    } catch (err) {
      next(err);
    }
  },
);

const usageRouter = Router();
usageRouter.get("/", validate(getUsageSchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const from = req.query.from
      ? new Date(req.query.from as string)
      : undefined;
    const to = req.query.to ? new Date(req.query.to as string) : undefined;
    const usage = await usageService.getUsage(authReq.tenant.id, from, to);
    res.json({ data: usage });
  } catch (err) {
    next(err);
  }
});

export {
  router,
  appleRouter,
  googleRouter,
  webhooksRouter,
  keysRouter,
  usageRouter,
};
