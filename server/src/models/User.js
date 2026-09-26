import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["OWNER", "STAFF", "PLATFORM_ADMIN"], default: "OWNER", immutable: true },
  businessIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Business" }],
  status: { type: String, enum: ["ACTIVE", "SUSPENDED"], default: "ACTIVE" },
}, { timestamps: true, versionKey: false });

export default mongoose.model("User", userSchema);

