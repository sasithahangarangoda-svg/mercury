import { z } from "zod";

export const includeInvoiceSchema = z.object({
  includeInReminder: z.boolean(),
});

export const settleInvoiceSchema = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});

export const updateInvoiceSchema = z.object({
  amount: z.number().positive().optional(),
  invoiceDate: z.coerce.date().optional(),
  remarks: z.string().trim().max(1000).optional().nullable(),
  includeInReminder: z.boolean().optional(),
});
