import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import Business from "../models/Business.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { findOrderingContext } from "./tableService.js";
import { emitBusinessEvent, emitCustomerOrderEvent } from "./socketHub.js";
import { HttpError } from "../utils/HttpError.js";

const trackingHash = (token) => createHash("sha256").update(token).digest("hex");
const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function toCustomerOrder(order, table, trackingToken) {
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
  const latestBusiness = await Business.findOneAndUpdate(
    { _id: business._id, status: "ACTIVE", isAcceptingOrders: true },
    { $inc: { orderSequence: 1 } },
    { new: true },
  ).select("orderSequence settings").lean();
  if (!latestBusiness) throw new HttpError(409, "This business has stopped taking orders.");
  const orderNumber = latestBusiness.orderSequence;
  const trackingToken = randomBytes(24).toString("base64url");
  const order = await Order.create({
    businessId: business._id,
    tableId: table._id,
    trackingTokenHash: trackingHash(trackingToken),
    orderNumber,
    customer: values.customer,
    orderType: table.type === "TABLE" ? "DINE_IN" : "PICKUP",
    items,
    subtotal,
    tax,
    discount: 0,
    total,
    currency: business.settings?.currency || "INR",
    paymentMethod: "CASH",
    paymentStatus: "PENDING",
    orderStatus: "PLACED",
    notes: values.notes,
    statusHistory: [{ status: "PLACED" }],
  });
  const adminOrder = await Order.findById(order._id).populate("tableId", "name type").lean();
  emitBusinessEvent(business._id, "order:new", serializeAdminOrder(adminOrder));
  return toCustomerOrder(order, table, trackingToken);
}

export async function getTrackedOrder(publicId, token) {
  if (!/^[a-f\d]{24}$/i.test(publicId) || !/^[a-zA-Z0-9_-]{32}$/.test(token)) throw new HttpError(404, "Order not found.");
  const order = await Order.findOne({ publicId }).select("+trackingTokenHash").populate("tableId", "name type").lean();
  const expected = order ? Buffer.from(order.trackingTokenHash, "hex") : Buffer.alloc(0);
  const supplied = Buffer.from(trackingHash(token), "hex");
  if (!order || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new HttpError(404, "Order not found.");
  return {
    publicId: order.publicId, orderNumber: order.orderNumber, orderType: order.orderType,
    tableName: order.tableId?.name || "Pickup", customerName: order.customer.name,
    items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, lineTotal: item.lineTotal })),
    subtotal: order.subtotal, tax: order.tax, total: order.total, currency: order.currency, paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod, orderStatus: order.orderStatus, notes: order.notes, createdAt: order.createdAt,
  };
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
  return adminOrder;
}
