import { z } from "zod";

const optionalText = (max) => z.string().trim().max(max).optional().default("");
const color = z.string().regex(/^#[\da-fA-F]{6}$/);
const imageUrl = z.union([z.literal(""), z.url().refine((value) => ["http:", "https:"].includes(new URL(value).protocol), "Use an http or https image URL")]).optional().default("");

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.string().trim().min(1).max(40),
  phone: optionalText(30),
  address: optionalText(200),
  razorpayLinkedAccountId: optionalText(100),
  description: optionalText(240),
  logo: imageUrl,
  coverImage: imageUrl,
  primaryColor: color.default("#2e5b48"),
  accentColor: color.default("#e8a765"),
  isAcceptingOrders: z.boolean().default(true),
}).strict();

export const updateBusinessSchema = createBusinessSchema;
