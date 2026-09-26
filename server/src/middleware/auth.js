import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

export async function requireAuth(req, _res, next) {
  const token = req.cookies?.taptray_session;
  if (!token) return next(new HttpError(401, "Please log in to continue."));

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { issuer: "taptray-api", audience: "taptray-owner" });
  } catch {
    return next(new HttpError(401, "Your session has expired. Please log in again."));
  }

  const user = await User.findById(payload.sub).select("name email role status").lean();
  if (!user || user.status !== "ACTIVE") return next(new HttpError(401, "Your session is no longer active. Please log in again."));
  req.user = { ...user, id: String(user._id) };
  return next();
}
