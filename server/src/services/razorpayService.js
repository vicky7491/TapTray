import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

function authorizationHeader() {
  return `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64")}`;
}

async function razorpayRequest(path, body) {
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: authorizationHeader(), "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Razorpay request failed:", response.status, result?.error?.code || "unknown");
    throw new HttpError(502, "Online payment could not be started. Please choose pay at the counter or try again.");
  }
  return result;
}

export async function createConnectedAccountOrder({ business, publicId, amount }) {
  if (!env.razorpayEnabled) throw new HttpError(503, "Online payments are not configured yet. Please pay at the counter.");
  if (!business.razorpayLinkedAccountId) throw new HttpError(409, "This shop has not finished setting up online payments. Please pay at the counter.");
  if ((business.settings?.currency || "INR") !== "INR") throw new HttpError(409, "Online payments are currently available for INR orders only.");
  const amountInPaise = Math.round(amount * 100);
  if (!Number.isSafeInteger(amountInPaise) || amountInPaise < 100) throw new HttpError(400, "Online payments must be at least ₹1.");
  const order = await razorpayRequest("/orders", {
    amount: amountInPaise,
    currency: "INR",
    receipt: publicId,
    payment_capture: 1,
    transfers: [{ account: business.razorpayLinkedAccountId, amount: amountInPaise, currency: "INR", notes: { taptray_order: publicId } }],
  });
  return order;
}

export function verifyCheckoutSignature(orderId, paymentId, signature) {
  if (!env.razorpayEnabled) throw new HttpError(503, "Online payments are not configured yet.");
  const expected = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest();
  let provided;
  try { provided = Buffer.from(signature, "hex"); } catch { provided = Buffer.alloc(0); }
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) throw new HttpError(400, "The payment could not be verified. Please contact the shop before trying again.");
}

export function verifyWebhookSignature(rawBody, signature) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !Buffer.isBuffer(rawBody) || !signature) return false;
  const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest();
  let provided;
  try { provided = Buffer.from(signature, "hex"); } catch { return false; }
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function fetchRazorpayPayment(paymentId) {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`);
}
