import { z } from "zod";
import { contactSchema } from "@/lib/validations/contact";

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().email().optional().nullable().or(z.literal("")),
  notes: z.string().optional().nullable(),
  marketingPerson: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  contacts: z.array(contactSchema).min(1, "Add at least one WhatsApp number"),
  aliasRawText: z.string().trim().optional(), // from upload unmatched
});

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  notes: z.string().optional().nullable(),
  marketingPerson: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});