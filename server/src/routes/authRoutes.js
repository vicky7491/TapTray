import { Router } from "express";
import rateLimit from "express-rate-limit";
import { currentUser, loginOwner, logout, signupOwner } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginSchema, signupSchema } from "../schemas/authSchemas.js";

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: "draft-8", legacyHeaders: false });
router.post("/signup", authLimiter, validateBody(signupSchema), signupOwner);
router.post("/login", authLimiter, validateBody(loginSchema), loginOwner);
router.post("/logout", logout);
router.get("/me", requireAuth, currentUser);

export default router;
