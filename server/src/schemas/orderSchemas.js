import { z } from "zod";

export const placeOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1).max(80),
    phone: z.string().trim().max(30).optional().default(""),
  }).strict(),
  items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{20}$/i), quantity: z.coerce.number().int().min(1).max(20) }).strict()).min(1).max(30),
  notes: z.string().trim().max(300).optional().default(""),
}).strict();

export const orderStatusSchema = z.object({
  orderStatus: z.enum(["ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
}).strict();
