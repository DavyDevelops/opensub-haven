import express from "express";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { apiKeyAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import {
  rateLimitMiddleware,
  usageTrackingMiddleware,
} from "./middleware/rate-limit.js";
import appsRouter from "./routes/apps.js";
import productsRouter from "./routes/products.js";
import subscriptionsRouter from "./routes/subscriptions.js";
import usersRouter from "./routes/users.js";
import {
  appleRouter,
  googleRouter,
  webhooksRouter,
  keysRouter,
  usageRouter,
} from "./routes/index.js";
import { logger } from "./lib/logger.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp({ logger }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "opensub-haven-api" });
  });

  app.use("/v1/apps", appsRouter);

  const protectedRouter = express.Router();
  protectedRouter.use(apiKeyAuth);
  protectedRouter.use(rateLimitMiddleware);
  protectedRouter.use(usageTrackingMiddleware);

  protectedRouter.use("/products", productsRouter);
  protectedRouter.use("/users", usersRouter);
  protectedRouter.use("/subscriptions", subscriptionsRouter);
  protectedRouter.use("/apple", appleRouter);
  protectedRouter.use("/google", googleRouter);
  protectedRouter.use("/webhooks", webhooksRouter);
  protectedRouter.use("/keys", keysRouter);
  protectedRouter.use("/usage", usageRouter);

  app.use("/v1", protectedRouter);

  app.use(errorHandler);

  return app;
}
