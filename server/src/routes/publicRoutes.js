import { Router } from "express";
import { createCustomerOrder, getCustomerOrder } from "../controllers/orderController.js";
import { validateBody } from "../middleware/validate.js";
import { placeOrderSchema } from "../schemas/orderSchemas.js";
import { loadPublicOrderingPage } from "../services/tableService.js";
import { success } from "../utils/response.js";

const router = Router();
router.get("/business/:slug/:code", async (req, res) => success(res, await loadPublicOrderingPage(req.params.slug, req.params.code)));
router.post("/business/:slug/:code/orders", validateBody(placeOrderSchema), createCustomerOrder);
router.get("/orders/:publicId", getCustomerOrder);

export default router;
