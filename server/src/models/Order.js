import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  productPublicId: { type: String, required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 20 },
  unitPrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const pushSubscriptionSchema = new mongoose.Schema({
  endpoint: { type: String, required: true, maxlength: 2048 },
  expirationTime: { type: Number, default: null },
  keys: {
    p256dh: { type: String, required: true, maxlength: 200 },
    auth: { type: String, required: true, maxlength: 100 },
  },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true, immutable: true },
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: "Table", required: true, index: true },
  publicId: { type: String, required: true, unique: true, default: () => randomBytes(12).toString("hex"), immutable: true },
  trackingTokenHash: { type: String, required: true, select: false },
  orderNumber: { type: Number, required: true },
  customer: {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, default: "", maxlength: 30 },
  },
  orderType: { type: String, enum: ["DINE_IN", "PICKUP", "TAKEAWAY"], required: true },
  items: { type: [orderItemSchema], required: true, validate: (items) => items.length > 0 },
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, default: 0, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  currency: { type: String, enum: ["INR", "USD", "GBP", "EUR"], default: "INR" },
  paymentStatus: { type: String, enum: ["PENDING", "PAID", "FAILED", "REFUNDED"], default: "PENDING" },
  paymentMethod: { type: String, enum: ["CASH", "UPI", "CARD", "CASH_AT_COUNTER", "UPI_AT_COUNTER", "RAZORPAY"], default: "CASH_AT_COUNTER" },
  razorpayOrderId: { type: String, default: "", index: true },
  razorpayPaymentId: { type: String, default: "" },
  pushSubscriptions: { type: [pushSubscriptionSchema], default: [] },
  orderStatus: { type: String, enum: ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"], default: "PLACED", index: true },
  notes: { type: String, default: "", maxlength: 300 },
  statusHistory: [{ status: { type: String, required: true }, at: { type: Date, default: Date.now } }],
}, { timestamps: true, versionKey: false });

orderSchema.index({ businessId: 1, createdAt: -1 });
orderSchema.index({ businessId: 1, orderNumber: 1 }, { unique: true });

export default mongoose.model("Order", orderSchema);
