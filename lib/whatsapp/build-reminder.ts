import { format } from "date-fns";
import { formatRs } from "@/lib/money";
import { sanitizeWhatsAppTemplateParam } from "@/lib/whatsapp/templateParams";

type Inv = {
  invoiceNumber: string;
  amount: number | string;
  invoiceDate: Date;
};

const INVOICE_LINE_SEPARATOR = " | ";
const MAX_INVOICE_LINES_CHARS = 950;

/**
 * Same shape as YC-Stocks payment reminders: single-line invoice list for WhatsApp
 * template body vars (newlines cause Meta error 132018).
 */
export function buildInvoiceList(invoices: Inv[], maxLen = MAX_INVOICE_LINES_CHARS) {
  if (invoices.length === 0) return "—";

  const parts = invoices.map(
    (i, index) =>
      `${index + 1}. ${i.invoiceNumber} — Due ${formatRs(i.amount)} (${format(i.invoiceDate, "dd MMM yyyy")})`
  );

  const lines: string[] = [];
  let used = 0;
  let hidden = 0;

  for (const line of parts) {
    const separatorLen = lines.length > 0 ? INVOICE_LINE_SEPARATOR.length : 0;
    const nextLen = used + separatorLen + line.length;
    if (nextLen > maxLen && lines.length > 0) {
      hidden += 1;
      continue;
    }
    lines.push(line);
    used = nextLen;
  }

  if (hidden > 0) {
    lines.push(`+${hidden} more invoice(s) — see total below`);
  }

  return lines.join(INVOICE_LINE_SEPARATOR);
}

export function buildTemplateParams(args: {
  customerName: string;
  invoices: Inv[];
  paymentInstructions: string;
}) {
  const total = args.invoices.reduce((s, i) => s + Number(i.amount), 0);
  return {
    body: [
      sanitizeWhatsAppTemplateParam(args.customerName),
      sanitizeWhatsAppTemplateParam(buildInvoiceList(args.invoices)),
      sanitizeWhatsAppTemplateParam(formatRs(total)),
      sanitizeWhatsAppTemplateParam(args.paymentInstructions),
    ] as [string, string, string, string],
    total,
  };
}
