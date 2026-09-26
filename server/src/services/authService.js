import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

const saltRounds = 12;
const sessionSeconds = 7 * 24 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: sessionSeconds * 1000,
};

export function clearSessionCookieOptions() {
  const { maxAge: _maxAge, ...options } = sessionCookieOptions;
  return options;
}

export function createSessionToken(user) {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(user._id),
    issuer: "taptray-api",
    audience: "taptray-owner",
    expiresIn: sessionSeconds,
  });
}

function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

export async function signup({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, saltRounds);
  const user = await User.create({ name, email, passwordHash, role: "OWNER" });
  return { user: publicUser(user), token: createSessionToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !passwordMatches || user.status !== "ACTIVE") throw new HttpError(401, "Email or password is incorrect.");
  return { user: publicUser(user), token: createSessionToken(user) };
}
