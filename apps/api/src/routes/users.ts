import { Router } from "express";
import { createUserSchema } from "@opensub-haven/shared";
import { UserService } from "../services/user.service.js";
import { validate } from "../middleware/error.js";
import { asAuthRequest } from "../middleware/auth.js";

const router = Router();
const userService = new UserService();

router.post("/", validate(createUserSchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const user = await userService.create(authReq.tenant.id, req.body);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
});

export default router;
