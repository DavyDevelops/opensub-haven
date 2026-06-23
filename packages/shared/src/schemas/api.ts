import { z } from "zod";
import { PLATFORMS, PLAN_TIERS } from "../constants.js";

export const createAppSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    planTier: z.enum(PLAN_TIERS).optional(),
  }),
});

export const getAppSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    identifier: z.string().min(1).max(255),
    platform: z.enum(PLATFORMS),
  }),
});

export const listProductsSchema = z.object({
  query: z.object({
    platform: z.enum(PLATFORMS).optional(),
  }),
});

export const getSubscriptionsSchema = z.object({
  params: z.object({
    userId: z.string().min(1),
  }),
});

export const createWebhookSchema = z.object({
  body: z.object({
    url: z.string().url(),
    secret: z.string().min(16).max(256),
    enabled: z.boolean().optional(),
  }),
});

export const replayWebhookSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});

export const appleVerifySchema = z.object({
  body: z.object({
    userId: z.string().min(1),
    productId: z.string().min(1),
    receipt: z.string().min(1),
  }),
});

export const googleVerifySchema = z.object({
  body: z.object({
    userId: z.string().min(1),
    productId: z.string().min(1),
    purchaseToken: z.string().min(1),
    packageName: z.string().min(1),
  }),
});

export const createApiKeySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    planTier: z.enum(PLAN_TIERS).optional(),
  }),
});

export const deleteApiKeySchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});

export const getUsageSchema = z.object({
  query: z.object({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    externalId: z.string().min(1).optional(),
    email: z.string().email().optional(),
  }),
});

export type CreateAppInput = z.infer<typeof createAppSchema>["body"];
export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>["body"];
export type AppleVerifyInput = z.infer<typeof appleVerifySchema>["body"];
export type GoogleVerifyInput = z.infer<typeof googleVerifySchema>["body"];
