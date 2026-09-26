import mongoose from "mongoose";
import { HttpError } from "../utils/HttpError.js";

export function validateObjectIdParams(...names) {
  return (req, _res, next) => {
    for (const name of names) {
      if (!mongoose.isValidObjectId(req.params[name])) return next(new HttpError(400, `The ${name} identifier is invalid.`));
    }
    return next();
  };
}
