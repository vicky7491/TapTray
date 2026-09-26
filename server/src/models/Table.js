import mongoose from "mongoose";

const tableSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 40 },
  type: { type: String, enum: ["TABLE", "COUNTER"], required: true, default: "TABLE" },
  number: { type: Number, min: 1 },
  capacity: { type: Number, default: 2, min: 1, max: 50 },
  publicCode: { type: String, required: true, lowercase: true, trim: true, maxlength: 48 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true, versionKey: false });

tableSchema.index({ businessId: 1, publicCode: 1 }, { unique: true });

export default mongoose.model("Table", tableSchema);
