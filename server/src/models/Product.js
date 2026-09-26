import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

const productSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true, immutable: true },
  publicId: { type: String, required: true, unique: true, default: () => randomBytes(10).toString("hex"), immutable: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  description: { type: String, default: "", maxlength: 240 },
  imageUrl: { type: String, default: "", maxlength: 1000 },
  price: { type: Number, required: true, min: 0, max: 100000 },
  isVegetarian: { type: Boolean, default: true },
  isAvailable: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0, min: 0 },
}, { timestamps: true, versionKey: false });

productSchema.index({ businessId: 1, categoryId: 1, sortOrder: 1 });

export default mongoose.model("Product", productSchema);
