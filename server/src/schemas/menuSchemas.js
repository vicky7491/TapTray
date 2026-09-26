import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(50),
  description: z.string().trim().max(160).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
}).strict();

export const productSchema = z.object({
  categoryId: z.string().regex(/^[a-f\d]{24}$/i),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional().default(""),
  imageUrl: z.union([z.literal(""), z.url().refine((value) => ["http:", "https:"].includes(new URL(value).protocol), "Use an http or https image URL")]).optional().default(""),
  price: z.coerce.number().min(0).max(100000),
  isVegetarian: z.boolean().optional().default(true),
  isAvailable: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
}).strict();
