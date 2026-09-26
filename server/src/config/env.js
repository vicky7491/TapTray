import { config as loadDotEnv } from "dotenv";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const serverEnvPath = fileURLToPath(new URL("../../.env", import.meta.url));
const rootEnvPath = fileURLToPath(new URL("../../../.env", import.meta.url));
loadDotEnv({ path: existsSync(serverEnvPath) ? serverEnvPath : rootEnvPath });

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must contain at least 32 characters"),
  FRONTEND_URL: z.url().default("http://localhost:5173"),
  CORS_ORIGINS: z.string().optional(),
});

const parsed = environmentSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid server environment:", parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "));
  process.exit(1);
}

const values = parsed.data;
export const env = {
  ...values,
  allowedOrigins: new Set([values.FRONTEND_URL, ...(values.CORS_ORIGINS || "").split(",")].map((origin) => origin.trim()).filter(Boolean)),
};
