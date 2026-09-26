import { HttpError } from "../utils/HttpError.js";

export function notFound(_req, _res, next) {
  next(new HttpError(404, "The requested page was not found."));
}

export function errorHandler(error, _req, res, _next) {
  if (error?.message === "Origin is not allowed by CORS") {
    return res.status(403).json({ success: false, message: "This app origin is not allowed." });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ success: false, message: "The request body contains invalid JSON." });
  }
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    const message = field === "email" ? "An account with this email already exists." : "This value is already in use.";
    return res.status(409).json({ success: false, message });
  }
  if (error?.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Please check the submitted details." });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ success: false, message: "The requested identifier is invalid." });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ success: false, message: error.message, ...(error.details ? { details: error.details } : {}) });
  }
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "The submitted content is too large." });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
}
