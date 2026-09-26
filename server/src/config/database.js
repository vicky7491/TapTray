import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  mongoose.set("sanitizeFilter", true);
  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.info("Connected to MongoDB");
}
