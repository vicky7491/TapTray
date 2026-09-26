import { z } from "zod";

export const createTableSchema = z.object({
  name: z.string().trim().min(1).max(40),
  type: z.enum(["TABLE", "COUNTER"]).default("TABLE"),
  number: z.coerce.number().int().positive().optional(),
  capacity: z.coerce.number().int().min(1).max(50).optional().default(2),
}).strict();

export const updateTableSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  capacity: z.coerce.number().int().min(1).max(50).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");
