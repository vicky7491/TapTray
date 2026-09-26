import { HttpError } from "../utils/HttpError.js";

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
      return next(new HttpError(400, "Please check the form details and try again.", details));
    }
    req.body = parsed.data;
    next();
  };
}

