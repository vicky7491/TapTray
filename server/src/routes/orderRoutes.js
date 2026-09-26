import { Router } from "express";
import { getOrders, patchOrderStatus } from "../controllers/orderController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateObjectIdParams } from "../middleware/validateObjectId.js";
import { validateBody } from "../middleware/validate.js";
import { orderStatusSchema } from "../schemas/orderSchemas.js";

const router = Router({ mergeParams: true });
router.use(requireAuth, validateObjectIdParams("businessId"));
router.get("/", getOrders);
router.patch("/:orderId/status", validateObjectIdParams("orderId"), validateBody(orderStatusSchema), patchOrderStatus);

export default router;
