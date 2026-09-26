import { Router } from "express";
import { deleteCategory, deleteProduct, getMenu, patchCategory, patchProduct, postCategory, postProduct } from "../controllers/menuController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateObjectIdParams } from "../middleware/validateObjectId.js";
import { validateBody } from "../middleware/validate.js";
import { categorySchema, productSchema } from "../schemas/menuSchemas.js";

const router = Router({ mergeParams: true });
router.use(requireAuth, validateObjectIdParams("businessId"));
router.get("/", getMenu);
router.post("/categories", validateBody(categorySchema), postCategory);
router.patch("/categories/:categoryId", validateObjectIdParams("categoryId"), validateBody(categorySchema), patchCategory);
router.delete("/categories/:categoryId", validateObjectIdParams("categoryId"), deleteCategory);
router.post("/products", validateBody(productSchema), postProduct);
router.patch("/products/:productId", validateObjectIdParams("productId"), validateBody(productSchema), patchProduct);
router.delete("/products/:productId", validateObjectIdParams("productId"), deleteProduct);

export default router;
