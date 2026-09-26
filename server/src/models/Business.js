import mongoose from "mongoose";

const hexColorPattern = /^#[\da-fA-F]{6}$/;
const businessSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true, immutable: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true, immutable: true },
  type: { type: String, required: true, trim: true, maxlength: 40 },
  logo: { type: String, default: "" },
  coverImage: { type: String, default: "" },
  description: { type: String, default: "", maxlength: 240 },
  phone: { type: String, default: "", maxlength: 30 },
  address: { type: String, default: "", maxlength: 200 },
  razorpayLinkedAccountId: { type: String, default: "", trim: true, maxlength: 100 },
  theme: {
    primaryColor: { type: String, default: "#2e5b48", match: hexColorPattern },
    accentColor: { type: String, default: "#e8a765", match: hexColorPattern },
  },
  settings: {
    currency: { type: String, default: "INR", enum: ["INR", "USD", "GBP", "EUR"] },
    taxRate: { type: Number, default: 0, min: 0, max: 30 },
    orderPrefix: { type: String, default: "", maxlength: 8 },
    acceptsOrdersWhenClosed: { type: Boolean, default: false },
  },
  orderSequence: { type: Number, default: 0, min: 0 },
  isAcceptingOrders: { type: Boolean, default: true },
  status: { type: String, enum: ["ACTIVE", "SUSPENDED"], default: "ACTIVE", index: true },
}, { timestamps: true, versionKey: false });

businessSchema.index({ ownerId: 1, createdAt: -1 });

export default mongoose.model("Business", businessSchema);
