import { clearSessionCookieOptions, login, sessionCookieOptions, signup } from "../services/authService.js";
import { success } from "../utils/response.js";

export async function signupOwner(req, res) {
  const result = await signup(req.body);
  res.cookie("taptray_session", result.token, sessionCookieOptions);
  return success(res, { user: result.user }, 201);
}

export async function loginOwner(req, res) {
  const result = await login(req.body);
  res.cookie("taptray_session", result.token, sessionCookieOptions);
  return success(res, { user: result.user });
}

export function logout(_req, res) {
  res.clearCookie("taptray_session", clearSessionCookieOptions());
  return success(res, { loggedOut: true });
}

export function currentUser(req, res) {
  return success(res, { user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
}

