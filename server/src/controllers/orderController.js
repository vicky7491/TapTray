import { listBusinessOrders, placeCustomerOrder, updateOrderStatus, getTrackedOrder } from "../services/orderService.js";
import { success } from "../utils/response.js";

const orderStatuses = new Set(["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]);

export async function getOrders(req, res) {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !orderStatuses.has(status)) return res.status(400).json({ success: false, message: "Order status filter is invalid." });
  return success(res, { orders: await listBusinessOrders(req.user.id, req.params.businessId, status) });
}
export async function patchOrderStatus(req, res) {
  return success(res, { order: await updateOrderStatus(req.user.id, req.params.businessId, req.params.orderId, req.body.orderStatus) });
}
export async function createCustomerOrder(req, res) {
  return success(res, { order: await placeCustomerOrder(req.params.slug, req.params.code, req.body) }, 201);
}
export async function getCustomerOrder(req, res) {
  return success(res, { order: await getTrackedOrder(req.params.publicId, req.get("x-order-tracking-token") || "") });
}
