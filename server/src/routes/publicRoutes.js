import { Router } from "express";
import { createCustomerOrder, getCustomerOrder, getPushPublicKey, subscribeOrderNotifications, verifyCustomerPayment } from "../controllers/orderController.js";
import { validateBody } from "../middleware/validate.js";
import { placeOrderSchema, pushSubscriptionSchema, razorpayVerifySchema } from "../schemas/orderSchemas.js";
import { loadPublicOrderingPage } from "../services/tableService.js";
import { success } from "../utils/response.js";

const router = Router();
router.get("/notifications/vapid-key", getPushPublicKey);
router.get("/business/:slug/:code", async (req, res) => success(res, await loadPublicOrderingPage(req.params.slug, req.params.code)));
router.post("/business/:slug/:code/orders", validateBody(placeOrderSchema), createCustomerOrder);
router.get("/orders/:publicId", getCustomerOrder);
router.post("/orders/:publicId/push-subscription", validateBody(pushSubscriptionSchema), subscribeOrderNotifications);
router.post("/orders/:publicId/payment/verify", validateBody(razorpayVerifySchema), verifyCustomerPayment);

export default router;
