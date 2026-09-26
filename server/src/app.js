import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { verifyBrowserOrigin } from "./middleware/csrfOrigin.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { razorpayWebhook } from "./controllers/orderController.js";
import authRoutes from "./routes/authRoutes.js";
import businessRoutes from "./routes/businessRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import { success } from "./utils/response.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", env.NODE_ENV === "production" ? 1 : false);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || env.allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
}));
app.use(compression());
app.use(express.json({ limit: "32kb", verify(req, _res, buffer) { if (req.originalUrl.startsWith("/api/payments/razorpay/webhook")) req.rawBody = Buffer.from(buffer); } }));
app.use(cookieParser());
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
app.use("/api", verifyBrowserOrigin);
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-8", legacyHeaders: false }));

app.get("/api/health", (_req, res) => success(res, { status: "ok" }));
app.use("/api/auth", authRoutes);
app.post("/api/payments/razorpay/webhook", razorpayWebhook);
app.use("/api/public/business", rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api/businesses", businessRoutes);
app.use("/api/businesses/:businessId/menu", menuRoutes);
app.use("/api/businesses/:businessId/tables", tableRoutes);
app.use("/api/businesses/:businessId/orders", orderRoutes);
app.use("/api/public", publicRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
