import { Router } from "express";
import { deleteTable, getTables, patchTable, postTable, regenerateQr } from "../controllers/tableController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateObjectIdParams } from "../middleware/validateObjectId.js";
import { validateBody } from "../middleware/validate.js";
import { createTableSchema, updateTableSchema } from "../schemas/tableSchemas.js";

const router = Router({ mergeParams: true });
router.use(requireAuth, validateObjectIdParams("businessId"));
router.get("/", getTables);
router.post("/", validateBody(createTableSchema), postTable);
router.patch("/:tableId", validateObjectIdParams("tableId"), validateBody(updateTableSchema), patchTable);
router.delete("/:tableId", validateObjectIdParams("tableId"), deleteTable);
router.post("/:tableId/regenerate-qr", validateObjectIdParams("tableId"), regenerateQr);

export default router;
