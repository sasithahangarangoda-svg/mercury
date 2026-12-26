import { z } from "zod";

/** Shared by the parser (server) and the column mapping screen (client). */
export const IMPORT_FIELDS = [
  { key: "customer", label: "Customer", required: true },
  { key: "invoiceNumber", label: "Invoice number", required: true },
  { key: "invoiceDate", label: "Invoice date", required: true },
  { key: "amount", label: "Amount outstanding", required: true },
  { key: "company", label: "Billing company", required: false },
  { key: "salesCategory", label: "Sales category", required: false },
  { key: "remarks", label: "Remarks", required: false },
  { key: "daysOverdue", label: "Days overdue", required: false },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["key"];
export type ColumnMap = Partial<Record<ImportField, number>>;

const column = z.number().int().min(1).max(16384).optional();

/** Anything left out is detected from the file. Columns and rows are 1-based. */
export const importMappingSchema = z.object({
  sheetIndex: z.number().int().min(0).optional(),
  /** 0 means the sheet has no header row. */
  headerRow: z.number().int().min(0).optional(),
  columns: z
    .object({
      customer: column,
      invoiceNumber: column,
      invoiceDate: column,
      amount: column,
      company: column,
      salesCategory: column,
      remarks: column,
      daysOverdue: column,
    })
    .optional(),
  /** Only affects dates stored as text, e.g. 03/04/2026. */
  dateOrder: z.enum(["dmy", "mdy"]).optional(),
  /** For grouped reports, where the customer is named once above its invoices. */
  fillDownCustomer: z.boolean().optional(),
});

export type ImportMapping = z.infer<typeof importMappingSchema>;

export type ImportPreview = {
  sheets: string[];
  headerRowOptions: { row: number; text: string }[];
  columns: { index: number; label: string; sample: string }[];
  mapping: Required<ImportMapping>;
  missing: ImportField[];
  /** Reasons a person should check the mapping before importing. */
  reviewReasons: string[];
  totals: { valid: number; invalid: number; amount: number };
  problems: { rowIndex: number; error: string }[];
  sampleRows: {
    rowIndex: number;
    customer: string;
    invoiceNumber: string;
    invoiceDate: string;
    amount: number;
  }[];
};
