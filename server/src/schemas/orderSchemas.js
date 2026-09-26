import { z } from "zod";

export const placeOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1).max(80),
    phone: z.string().trim().max(30).optional().default(""),
  }).strict(),
  items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{20}$/i), quantity: z.coerce.number().int().min(1).max(20) }).strict()).min(1).max(30),
  notes: z.string().trim().max(300).optional().default(""),
  paymentMethod: z.enum(["CASH_AT_COUNTER", "UPI_AT_COUNTER", "RAZORPAY"]).optional().default("CASH_AT_COUNTER"),
}).strict();

export const razorpayVerifySchema = z.object({
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-f\d]{64}$/i),
}).strict();

export const pushSubscriptionSchema = z.object({
  endpoint: z.url().max(2048).refine((value) => new URL(value).protocol === "https:", "Push endpoint must use HTTPS"),
  expirationTime: z.number().positive().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(10).max(100),
  }).strict(),
}).strict();

export const paidStatusSchema = z.object({
  paymentStatus: z.literal("PAID"),
}).strict();

export const orderStatusSchema = z.object({
  orderStatus: z.enum(["ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
}).strict();
