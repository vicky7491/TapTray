import { createHash, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { parse } from "cookie";
import { Server } from "socket.io";
import mongoose from "mongoose";
import { env } from "./env.js";
import Business from "../models/Business.js";
import Order from "../models/Order.js";
import User from "../models/User.js";

function hashToken(value) {
  return createHash("sha256").update(value).digest();
}

export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: [...env.allowedOrigins], credentials: true },
    transports: ["websocket", "polling"],
  });

  io.use(async (socket, next) => {
    const origin = socket.handshake.headers.origin;
    if (origin && !env.allowedOrigins.has(origin)) return next(new Error("Origin is not allowed."));
    const token = parse(socket.handshake.headers.cookie || "").taptray_session;
    if (!token) return next();
    try {
      const payload = jwt.verify(token, env.JWT_SECRET, { issuer: "taptray-api", audience: "taptray-owner" });
      const user = await User.findById(payload.sub).select("_id status").lean();
      if (user?.status === "ACTIVE") socket.data.ownerId = String(user._id);
    } catch {
      socket.data.ownerId = null;
    }
    next();
  });

  io.on("connection", (socket) => {
    socket.on("join-business", async (payload = {}, acknowledge = () => {}) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      if (!socket.data.ownerId || typeof payload.businessId !== "string" || !mongoose.isValidObjectId(payload.businessId)) return reply({ ok: false });
      try {
        const owned = await Business.exists({ _id: payload.businessId, ownerId: socket.data.ownerId, status: "ACTIVE" });
        if (!owned) return reply({ ok: false });
        socket.join(`business:${payload.businessId}`);
        reply({ ok: true });
      } catch { reply({ ok: false }); }
    });

    socket.on("watch-order", async (payload = {}, acknowledge = () => {}) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      if (typeof payload.publicId !== "string" || typeof payload.trackingToken !== "string") return reply({ ok: false });
      if (!/^[a-f\d]{24}$/i.test(payload.publicId) || !/^[a-zA-Z0-9_-]{32}$/.test(payload.trackingToken)) return reply({ ok: false });
      try {
        const order = await Order.findOne({ publicId: payload.publicId }).select("+trackingTokenHash publicId").lean();
        if (!order) return reply({ ok: false });
        const expected = Buffer.from(order.trackingTokenHash, "hex");
        const supplied = hashToken(payload.trackingToken);
        if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return reply({ ok: false });
        socket.join(`order:${order.publicId}`);
        reply({ ok: true });
      } catch { reply({ ok: false }); }
    });
  });

  return io;
}
