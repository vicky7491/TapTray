import { Router } from "express";
import { createBusinessProfile, getBusinessProfile, listBusinesses, updateBusinessProfile } from "../controllers/businessController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createBusinessSchema, updateBusinessSchema } from "../schemas/businessSchemas.js";
import { validateObjectIdParams } from "../middleware/validateObjectId.js";

const router = Router();
router.use(requireAuth);
router.get("/", listBusinesses);
router.post("/", validateBody(createBusinessSchema), createBusinessProfile);
router.get("/:businessId", validateObjectIdParams("businessId"), getBusinessProfile);
router.patch("/:businessId", validateObjectIdParams("businessId"), validateBody(updateBusinessSchema), updateBusinessProfile);

export default router;
