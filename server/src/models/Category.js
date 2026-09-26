import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

const categorySchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true, immutable: true },
  publicId: { type: String, required: true, unique: true, default: () => randomBytes(10).toString("hex"), immutable: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
  description: { type: String, default: "", maxlength: 160 },
  sortOrder: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });

categorySchema.index({ businessId: 1, name: 1 }, { unique: true });
categorySchema.index({ businessId: 1, sortOrder: 1 });

export default mongoose.model("Category", categorySchema);
