import { addOrderPushSubscription, applyRazorpayWebhook, listBusinessOrders, placeCustomerOrder, recordCounterPayment, updateOrderStatus, getTrackedOrder, verifyOrderPayment } from "../services/orderService.js";
import { success } from "../utils/response.js";
import { env } from "../config/env.js";
import { verifyWebhookSignature } from "../services/razorpayService.js";

const orderStatuses = new Set(["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]);

export async function getOrders(req, res) {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !orderStatuses.has(status)) return res.status(400).json({ success: false, message: "Order status filter is invalid." });
  return success(res, { orders: await listBusinessOrders(req.user.id, req.params.businessId, status) });
}
export async function patchOrderStatus(req, res) {
  return success(res, { order: await updateOrderStatus(req.user.id, req.params.businessId, req.params.orderId, req.body.orderStatus) });
}
export async function patchCounterPayment(req, res) {
  return success(res, { order: await recordCounterPayment(req.user.id, req.params.businessId, req.params.orderId) });
}
export async function createCustomerOrder(req, res) {
  return success(res, { order: await placeCustomerOrder(req.params.slug, req.params.code, req.body) }, 201);
}
export async function getCustomerOrder(req, res) {
  return success(res, { order: await getTrackedOrder(req.params.publicId, req.get("x-order-tracking-token") || "") });
}
export async function subscribeOrderNotifications(req, res) {
  return success(res, await addOrderPushSubscription(req.params.publicId, req.get("x-order-tracking-token") || "", req.body));
}
export async function verifyCustomerPayment(req, res) {
  return success(res, { order: await verifyOrderPayment(req.params.publicId, req.get("x-order-tracking-token") || "", req.body) });
}
export function getPushPublicKey(_req, res) {
  return success(res, { enabled: env.webPushEnabled, publicKey: env.webPushEnabled ? env.WEB_PUSH_PUBLIC_KEY : "" });
}
export async function razorpayWebhook(req, res) {
  if (!verifyWebhookSignature(req.rawBody, req.get("x-razorpay-signature"))) return res.status(401).json({ success: false, message: "Webhook signature is invalid." });
  await applyRazorpayWebhook(req.body);
  return res.status(200).json({ success: true });
}
