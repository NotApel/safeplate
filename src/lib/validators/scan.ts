import { z } from "zod";

export const analyzeScanSchema = z.object({
  productName: z
    .string()
    .trim()
    .max(120, "Product name is too long")
    .optional()
    .default(""),
  ingredientsText: z
    .string()
    .trim()
    .min(1, "Ingredients text is required")
    .max(8000, "Ingredients text is too long"),
  isOcrReliable: z.boolean(),
  ocrFailureReasons: z.array(z.string()).max(10).optional().default([]),
  ocrConfidence: z.number().min(0).max(100).nullable().optional().default(null),
});