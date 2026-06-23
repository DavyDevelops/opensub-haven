import { Router } from "express";
import { createProductSchema, listProductsSchema } from "@opensub-haven/shared";
import { ProductService } from "../services/product.service.js";
import { validate } from "../middleware/error.js";
import { asAuthRequest } from "../middleware/auth.js";

const router = Router();
const productService = new ProductService();

router.post("/", validate(createProductSchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const product = await productService.create(authReq.tenant.id, req.body);
    res.status(201).json({ data: product });
  } catch (err) {
    next(err);
  }
});

router.get("/", validate(listProductsSchema), async (req, res, next) => {
  try {
    const authReq = asAuthRequest(req);
    const products = await productService.list(
      authReq.tenant.id,
      req.query.platform as string | undefined,
    );
    res.json({ data: products });
  } catch (err) {
    next(err);
  }
});

export default router;
