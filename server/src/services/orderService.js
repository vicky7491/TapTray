import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import Business from "../models/Business.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { findOrderingContext } from "./tableService.js";
import { emitBusinessEvent, emitCustomerOrderEvent } from "./socketHub.js";
import { createConnectedAccountOrder, fetchRazorpayPayment, verifyCheckoutSignature } from "./razorpayService.js";
import { sendOrderReadyPush } from "./pushService.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

const trackingHash = (token) => createHash("sha256").update(token).digest("hex");
const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function toCustomerOrder(order, table, trackingToken, businessName = "") {
  return {
    publicId: order.publicId,
    trackingToken,
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    tableName: table.name,
    customerName: order.customer.name,
    items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, lineTotal: item.lineTotal })),
    subtotal: order.subtotal,
    tax: order.tax,
    total: order.total,
    currency: order.currency,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    businessName,
    razorpayKeyId: order.paymentMethod === "RAZORPAY" ? env.RAZORPAY_KEY_ID : "",
    razorpayOrderId: order.razorpayOrderId,
    orderStatus: order.orderStatus,
    notes: order.notes,
    createdAt: order.createdAt,
  };
}

function toPublicStatus(order) {
  return { publicId: order.publicId, orderNumber: order.orderNumber, orderStatus: order.orderStatus, updatedAt: order.updatedAt };
}

export function serializeAdminOrder(order) {
  return {
    id: String(order._id),
    businessId: String(order.businessId),
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    table: order.tableId ? { name: order.tableId.name, type: order.tableId.type } : null,
    customer: order.customer,
    items: order.items,
    subtotal: order.subtotal,
    tax: order.tax,
    discount: order.discount,
    total: order.total,
    currency: order.currency,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    razorpayOrderId: order.razorpayOrderId,
    orderStatus: order.orderStatus,
    notes: order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export async function placeCustomerOrder(slug, code, values) {
  const { business, table } = await findOrderingContext(slug, code);
  const quantities = new Map();
  for (const item of values.items) {
    const next = (quantities.get(item.productId) || 0) + item.quantity;
    if (next > 20) throw new HttpError(400, "A product can be ordered up to 20 times per order.");
    quantities.set(item.productId, next);
  }
  const items = [];
  for (const [publicId, quantity] of quantities) {
    const product = await Product.findOne({ businessId: business._id, publicId, isAvailable: true }).lean();
    if (!product) throw new HttpError(409, "One of the items is no longer available. Refresh the menu and try again.");
    const lineTotal = money(product.price * quantity);
    items.push({ productId: product._id, productPublicId: product.publicId, name: product.name, quantity, unitPrice: product.price, lineTotal });
  }
  const subtotal = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
  const taxRate = business.settings?.taxRate || 0;
  const tax = money(subtotal * taxRate / 100);
  const total = money(subtotal + tax);
  const paymentMethod = values.paymentMethod || "CASH_AT_COUNTER";
  if (paymentMethod === "RAZORPAY" && ((business.settings?.currency || "INR") !== "INR" || !business.razorpayLinkedAccountId || !env.razorpayEnabled)) {
    throw new HttpError(409, "Online payments are not set up for this shop yet. Choose cash or UPI at the counter.");
  }
  const latestBusiness = await Business.findOneAndUpdate(
    { _id: business._id, status: "ACTIVE", isAcceptingOrders: true },
    { $inc: { orderSequence: 1 } },
    { new: true },
  ).select("orderSequence settings").lean();
  if (!latestBusiness) throw new HttpError(409, "This business has stopped taking orders.");
  const orderNumber = latestBusiness.orderSequence;
  const trackingToken = randomBytes(24).toString("base64url");
  const publicId = randomBytes(12).toString("hex");
  const gatewayOrder = paymentMethod === "RAZORPAY" ? await createConnectedAccountOrder({ business, publicId, amount: total }) : null;
  const order = await Order.create({
    businessId: business._id,
    tableId: table._id,
    trackingTokenHash: trackingHash(trackingToken),
    publicId,
    orderNumber,
    customer: values.customer,
    orderType: table.type === "TABLE" ? "DINE_IN" : "PICKUP",
    items,
    subtotal,
    tax,
    discount: 0,
    total,
    currency: business.settings?.currency || "INR",
    paymentMethod,
    paymentStatus: "PENDING",
    razorpayOrderId: gatewayOrder?.id || "",
    orderStatus: "PLACED",
    notes: values.notes,
    statusHistory: [{ status: "PLACED" }],
  });
  const adminOrder = await Order.findById(order._id).populate("tableId", "name type").lean();
  emitBusinessEvent(business._id, "order:new", serializeAdminOrder(adminOrder));
  return toCustomerOrder(order, table, trackingToken, business.name);
}

async function findTrackedOrder(publicId, token) {
  if (!/^[a-f\d]{24}$/i.test(publicId) || !/^[a-zA-Z0-9_-]{32}$/.test(token)) throw new HttpError(404, "Order not found.");
  const order = await Order.findOne({ publicId }).select("+trackingTokenHash").populate("tableId", "name type").populate("businessId", "name").lean();
  const expected = order ? Buffer.from(order.trackingTokenHash, "hex") : Buffer.alloc(0);
  const supplied = Buffer.from(trackingHash(token), "hex");
  if (!order || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new HttpError(404, "Order not found.");
  return order;
}

export async function getTrackedOrder(publicId, token) {
  const order = await findTrackedOrder(publicId, token);
  return {
    publicId: order.publicId, orderNumber: order.orderNumber, orderType: order.orderType,
    tableName: order.tableId?.name || "Pickup", customerName: order.customer.name,
    businessName: order.businessId?.name || "The shop",
    items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, lineTotal: item.lineTotal })),
    subtotal: order.subtotal, tax: order.tax, total: order.total, currency: order.currency, paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    razorpayOrderId: order.razorpayOrderId, razorpayKeyId: order.paymentMethod === "RAZORPAY" ? env.RAZORPAY_KEY_ID : "",
    orderStatus: order.orderStatus, notes: order.notes, createdAt: order.createdAt,
  };
}

export async function addOrderPushSubscription(publicId, token, subscription) {
  const order = await findTrackedOrder(publicId, token);
  const exists = order.pushSubscriptions?.some((item) => item.endpoint === subscription.endpoint);
  if (!exists) await Order.updateOne({ _id: order._id }, { $push: { pushSubscriptions: subscription } });
  return { subscribed: true };
}

export async function verifyOrderPayment(publicId, token, values) {
  const order = await findTrackedOrder(publicId, token);
  if (order.paymentMethod !== "RAZORPAY" || !order.razorpayOrderId || values.razorpay_order_id !== order.razorpayOrderId) throw new HttpError(409, "This payment does not match the order.");
  verifyCheckoutSignature(order.razorpayOrderId, values.razorpay_payment_id, values.razorpay_signature);
  const payment = await fetchRazorpayPayment(values.razorpay_payment_id);
  if (payment.order_id !== order.razorpayOrderId || payment.status !== "captured") throw new HttpError(409, "Your payment is still processing. Refresh this page in a moment.");
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: "PAID" } },
    { $set: { paymentStatus: "PAID", razorpayPaymentId: payment.id } },
    { new: true },
  ).populate("tableId", "name type").lean();
  if (updated) emitBusinessEvent(order.businessId._id || order.businessId, "order:updated", serializeAdminOrder(updated));
  return getTrackedOrder(publicId, token);
}

export async function recordCounterPayment(ownerId, businessId, orderId) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).select("_id").lean();
  if (!business) throw new HttpError(404, "Business not found.");
  const order = await Order.findOne({ _id: orderId, businessId });
  if (!order) throw new HttpError(404, "Order not found.");
  if (!["CASH_AT_COUNTER", "UPI_AT_COUNTER", "CASH", "UPI"].includes(order.paymentMethod)) throw new HttpError(409, "Online payment status is confirmed by Razorpay.");
  order.paymentStatus = "PAID";
  await order.save();
  const result = await Order.findById(order._id).populate("tableId", "name type").lean();
  const adminOrder = serializeAdminOrder(result);
  emitBusinessEvent(businessId, "order:updated", adminOrder);
  emitCustomerOrderEvent(order.publicId, "payment:updated", { paymentStatus: "PAID" });
  return adminOrder;
}

export async function applyRazorpayWebhook(event) {
  const payment = event?.payload?.payment?.entity;
  if (!payment?.order_id || !payment?.id) return;
  const status = event.event === "payment.captured" ? "PAID" : event.event === "payment.failed" ? "FAILED" : "";
  if (!status) return;
  const order = await Order.findOneAndUpdate(
    { razorpayOrderId: payment.order_id, paymentStatus: { $ne: "PAID" } },
    { $set: { paymentStatus: status, ...(status === "PAID" ? { razorpayPaymentId: payment.id } : {}) } },
    { new: true },
  ).populate("tableId", "name type").lean();
  if (!order) return;
  emitBusinessEvent(order.businessId, "order:updated", serializeAdminOrder(order));
  emitCustomerOrderEvent(order.publicId, "payment:updated", { paymentStatus: order.paymentStatus });
}

export async function listBusinessOrders(ownerId, businessId, status) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).select("_id").lean();
  if (!business) throw new HttpError(404, "Business not found.");
  const filter = { businessId };
  if (status) filter.orderStatus = status;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).populate("tableId", "name type").lean();
  return orders.map(serializeAdminOrder);
}

const transitions = {
  PLACED: new Set(["ACCEPTED", "CANCELLED"]),
  ACCEPTED: new Set(["PREPARING", "CANCELLED"]),
  PREPARING: new Set(["READY", "CANCELLED"]),
  READY: new Set(["COMPLETED", "CANCELLED"]),
  COMPLETED: new Set(),
  CANCELLED: new Set(),
};

export async function updateOrderStatus(ownerId, businessId, orderId, nextStatus) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).select("_id").lean();
  if (!business) throw new HttpError(404, "Business not found.");
  const order = await Order.findOne({ _id: orderId, businessId });
  if (!order) throw new HttpError(404, "Order not found.");
  if (!transitions[order.orderStatus]?.has(nextStatus)) throw new HttpError(409, `This order cannot move from ${order.orderStatus} to ${nextStatus}.`);
  order.orderStatus = nextStatus;
  order.statusHistory.push({ status: nextStatus, at: new Date() });
  await order.save();
  const result = await Order.findById(order._id).populate("tableId", "name type").lean();
  const adminOrder = serializeAdminOrder(result);
  emitBusinessEvent(businessId, "order:updated", adminOrder);
  emitCustomerOrderEvent(order.publicId, "order:status", toPublicStatus(order));
  if (nextStatus === "READY") void sendOrderReadyPush(order.toObject()).catch((error) => console.error("Order-ready push failed:", error.message));
  return adminOrder;
}
