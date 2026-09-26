import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

const writeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function verifyBrowserOrigin(req, _res, next) {
  if (req.path === "/payments/razorpay/webhook") return next();
  if (!writeMethods.has(req.method)) return next();
  const origin = req.get("origin");
  if (!origin || !env.allowedOrigins.has(origin)) {
    return next(new HttpError(403, "This request did not come from an allowed app origin."));
  }
  next();
}
