import { Router } from "express";
import { createAppSchema, getAppSchema } from "@opensub-haven/shared";
import { AppService } from "../services/app.service.js";
import { validate } from "../middleware/error.js";
import { apiKeyAuth, asAuthRequest, requireAppOwnership } from "../middleware/auth.js";

const router = Router();
const appService = new AppService();

router.post("/", validate(createAppSchema), async (req, res, next) => {
  try {
    const app = await appService.create(req.body);
    res.status(201).json({ data: app });
  } catch (err) {
    next(err);
  }
});

router.get(
  "/:id",
  apiKeyAuth,
  validate(getAppSchema),
  async (req, res, next) => {
    try {
      const authReq = asAuthRequest(req);
      requireAppOwnership(String(req.params.id), authReq);
      const app = await appService.getById(String(req.params.id));
      res.json({ data: app });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
