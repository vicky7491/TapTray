import { createCategory, createProduct, listMenu, removeCategory, removeProduct, updateCategory, updateProduct } from "../services/menuService.js";
import { success } from "../utils/response.js";

export async function getMenu(req, res) {
  return success(res, await listMenu(req.user.id, req.params.businessId));
}
export async function postCategory(req, res) {
  return success(res, { category: await createCategory(req.user.id, req.params.businessId, req.body) }, 201);
}
export async function patchCategory(req, res) {
  return success(res, { category: await updateCategory(req.user.id, req.params.businessId, req.params.categoryId, req.body) });
}
export async function deleteCategory(req, res) {
  return success(res, { category: await removeCategory(req.user.id, req.params.businessId, req.params.categoryId) });
}
export async function postProduct(req, res) {
  return success(res, { product: await createProduct(req.user.id, req.params.businessId, req.body) }, 201);
}
export async function patchProduct(req, res) {
  return success(res, { product: await updateProduct(req.user.id, req.params.businessId, req.params.productId, req.body) });
}
export async function deleteProduct(req, res) {
  return success(res, { product: await removeProduct(req.user.id, req.params.businessId, req.params.productId) });
}
