import webPush from "web-push";
import { env } from "../config/env.js";
import Order from "../models/Order.js";

if (env.webPushEnabled) webPush.setVapidDetails(env.WEB_PUSH_SUBJECT, env.WEB_PUSH_PUBLIC_KEY, env.WEB_PUSH_PRIVATE_KEY);

export async function sendOrderReadyPush(order) {
  if (!env.webPushEnabled) {
    console.warn("Order-ready push skipped: VAPID keys are missing, invalid, or mismatched.", { orderNumber: order.orderNumber });
    return;
  }
  if (!order.pushSubscriptions?.length) {
    console.warn("Order-ready push skipped: this order has no saved customer subscription.", { orderNumber: order.orderNumber });
    return;
  }
  const payload = JSON.stringify({
    title: "Your order is ready",
    body: `Token #${String(order.orderNumber).padStart(3, "0")} is ready to collect.`,
    url: `/track/${order.publicId}`,
    publicId: order.publicId,
    tag: `taptray-order-${order.publicId}`,
  });
  const results = await Promise.allSettled(order.pushSubscriptions.map((subscription) => webPush.sendNotification(subscription, payload, { TTL: 3600, urgency: "high" })));
  const delivered = results.filter((result) => result.status === "fulfilled").length;
  const rejected = results.filter((result) => result.status === "rejected");
  if (rejected.length) {
    console.error("Order-ready push delivery failed.", {
      orderNumber: order.orderNumber,
      subscriptionCount: results.length,
      delivered,
      failures: rejected.map(({ reason }) => ({ statusCode: reason?.statusCode || null, code: reason?.code || null })),
    });
  } else {
    console.info("Order-ready push delivered.", { orderNumber: order.orderNumber, subscriptionCount: delivered });
  }
  const expiredEndpoints = results.flatMap((result, index) => result.status === "rejected" && [404, 410].includes(result.reason?.statusCode) ? [order.pushSubscriptions[index].endpoint] : []);
  if (expiredEndpoints.length) await Order.updateOne({ _id: order._id }, { $pull: { pushSubscriptions: { endpoint: { $in: expiredEndpoints } } } });
}
