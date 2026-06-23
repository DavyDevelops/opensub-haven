import { Router } from "express";
import { getSubscriptionsSchema } from "@opensub-haven/shared";
import { SubscriptionService } from "../services/subscription.service.js";
import { validate } from "../middleware/error.js";
import { asAuthRequest } from "../middleware/auth.js";

const router = Router();
const subscriptionService = new SubscriptionService();

router.get(
  "/:userId",
  validate(getSubscriptionsSchema),
  async (req, res, next) => {
    try {
      const authReq = asAuthRequest(req);
      const subscriptions = await subscriptionService.listForUser(
        authReq.tenant.id,
        String(req.params.userId),
      );
      res.json({ data: subscriptions });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
