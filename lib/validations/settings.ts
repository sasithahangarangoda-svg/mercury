import { z } from "zod";

export const themePreferencesSchema = z.object({
  mode: z.enum(["light", "dark", "system"]),
  accent: z.enum([
    "sky",
    "ocean",
    "mint",
    "indigo",
    "purple",
    "pink",
    "orange",
    "slate",
  ]),
  fontSize: z.enum(["sm", "md", "lg"]),
});

export const settingsSchema = z.object({
  paymentInstructions: z.string().trim().min(1).max(2000).optional(),
  defaultCurrency: z.string().default("LKR").optional(),
  whatsappTemplateName: z.string().min(1).optional(),
  supportContact: z.string().optional().nullable(),
  theme: themePreferencesSchema.optional(),
});

export const scheduleSchema = z.object({
  label: z.string().min(1),
  timeOfDay: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm"),
  timezone: z.string().default("Asia/Colombo"),
  isActive: z.boolean().default(true),
});
