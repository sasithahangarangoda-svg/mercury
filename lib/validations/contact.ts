import { z } from "zod";
import { toE164PhoneNumber } from "@/lib/phone";

export const contactSchema = z.object({
  label: z.string().trim().max(80).optional().nullable(),
  phoneNumber: z.string().trim().min(7).max(20),
  optedIn: z.boolean().default(true),
  isActive: z.boolean().default(true),
  isPrimary: z.boolean().default(false),
}).transform((data) => ({
  ...data,
  phoneNumber: toE164PhoneNumber(data.phoneNumber), 
}));