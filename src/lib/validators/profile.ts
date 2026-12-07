import { z } from "zod";

export const updateTracePreferenceSchema = z.object({
  tracePreference: z.enum(["caution", "avoid"]),
});

export const toggleAllergenSchema = z.object({
  allergenId: z.string().uuid("Invalid allergen ID"),
  enabled: z.boolean(),
});

export const addCustomAllergenSchema = z.object({
  customName: z
    .string()
    .trim()
    .min(2, "Allergen name must be at least 2 characters")
    .max(60, "Allergen name must be 60 characters or fewer"),
});

export const deleteUserAllergenSchema = z.object({
  id: z.string().uuid("Invalid entry ID"),
});
