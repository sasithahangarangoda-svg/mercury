import { Readable } from "node:stream";

import ExcelJS from "exceljs";

import {
  IMPORT_FIELDS,
  type ColumnMap,
  type ImportField,
  type ImportMapping,
  type ImportPreview,
} from "@/lib/excel/fields";

export type ParsedDebtorsRow = {
  rowIndex: number;
  salesCategory?: string;
  companyText?: string;
  rawCustomerText: string;
  invoiceNumber?: string;
  invoiceDate?: Date;
  amount?: number;
  remarks?: string;
  daysOverdue?: number;
  isValid: boolean;
  validationError?: string;
};

/** A problem with the file itself; the message is safe to show to the user. */
export class ImportFileError extends Error {}

type CellScalar = string | number | boolean | Date | undefined;
type DateOrder = "dmy" | "mdy";

const HEADER_SCAN_ROWS = 30;
const MAX_COLUMNS = 100;

/**
 * Exact header names, normalized, best match first. Headers that match only a
 * FUZZY pattern are suggested but always sent for review.
 */
const HEADER_NAMES: Record<ImportField, string[]> = {
  customer: [
    "customer", "customer name", "client", "client name", "debtor",
    "debtor name", "account name", "party name", "bill to",
  ],
  invoiceNumber: [
    "invoice no", "invoice number", "invoice", "invoice id", "invoice ref",
    "inv no", "inv number", "inv", "bill no", "bill number", "document no",
    "document number", "doc no",
  ],
  invoiceDate: [
    "invoice date", "inv date", "date of invoice", "bill date",
    "document date", "doc date", "date",
  ],
  amount: [
    "outstanding", "outstanding amount", "amount outstanding", "balance",
    "balance due", "outstanding balance", "amount due", "due amount",
    "open balance", "amount", "invoice amount", "total", "total amount",
    "invoice total", "invoice value", "value",
  ],
  company: ["company", "billing company", "billing entity", "entity"],
  salesCategory: ["sales category", "category", "sales type"],
  remarks: ["remarks", "remark", "notes", "note", "comments", "comment"],
  daysOverdue: [
    "no of days", "days overdue", "overdue days", "days outstanding", "days",
    "age days", "age",
  ],
};

const HEADER_FUZZY: Partial<Record<ImportField, RegExp>> = {
  customer: /customer|client|debtor|party|buyer|company|^name$/,
  invoiceNumber: /(inv|bill|doc|ref).*(no|num|id|ref)\b|^ref/,
  invoiceDate: /^(?!.*(due|paid|payment|remind)).*\bdate/,
  amount: /amount|balance|outstanding|\bdue$|value|total/,
};

function normalizeHeader(value: string) {
  return value
    .toLowerCase()
    .replace(/#/g, " no ")
    .replace(/\((lkr|rs|usd)\.?\)/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Resolves formulas, rich text and links to the plain value the user sees. */
function readCell(row: ExcelJS.Row, column: number | undefined): CellScalar {
  if (!column) return undefined;
  const value = row.getCell(column).value;
  if (value == null) return undefined;
  if (typeof value !== "object" || value instanceof Date) return value;
  if ("richText" in value) return value.richText.map((t) => t.text).join("");
  if ("formula" in value || "sharedFormula" in value) {
    const result = value.result;
    if (result == null) return undefined;
    if (typeof result === "object" && !(result instanceof Date)) return undefined;
    return result;
  }
  if ("text" in value) {
    // exceljs types this as string, but a formatted link holds rich text.
    const text: unknown = value.text;
    if (typeof text === "string") return text;
    if (text && typeof text === "object" && "richText" in text) {
      return (text as ExcelJS.CellRichTextValue).richText
        .map((t) => t.text)
        .join("");
    }
  }
  return undefined;
}

function toText(value: CellScalar) {
  if (value == null) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

export function parseAmount(value: CellScalar): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string") return undefined;

  // Accept a currency marker, but not arbitrary text around the number.
  let text = value
    .replace(/[\s\u00a0']/g, "")
    .replace(/^([-(]*)(lkr|rs|usd|eur|gbp|inr|aud)\.?/i, "$1")
    .replace(/(lkr|rs|usd|eur|gbp|inr|aud)\.?(\)?)$/i, "$2")
    .replace(/[$€£₹]/g, "")
    .replace(/\/[-=]$/, "");
  let sign = 1;
  const wrapped = /^\((.+)\)$/.exec(text);
  if (wrapped) {
    sign = -1;
    text = wrapped[1];
  } else if (/^-|-$/.test(text)) {
    sign = -1;
    text = text.replace(/^-|-$/, "");
  }

  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(text) || /^\d+,\d{1,2}$/.test(text)) {
    text = text.replace(/\./g, "").replace(",", "."); // 1.234,56
  } else if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(text)) {
    text = text.replace(/,/g, ""); // 1,234.56 or 12,34,567.00
  }
  return /^(\d+\.?\d*|\.\d+)$/.test(text) ? sign * Number(text) : undefined;
}

function utcDate(year: number, month: number, day: number) {
  const fullYear = year < 100 ? 2000 + year : year;
  if (fullYear < 1990 || fullYear > 2100) return undefined;
  const date = new Date(Date.UTC(fullYear, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : undefined;
}

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const NUMERIC_DATE = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4}|\d{2})\b/;

export function parseDate(value: CellScalar, order: DateOrder): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  if (typeof value !== "number" && typeof value !== "string") return undefined;

  const text = String(value).trim();
  let match = /^(\d{4})(\d{2})(\d{2})$/.exec(text);
  if (match) return utcDate(+match[1], +match[2], +match[3]);

  // Excel stores dates as days since 1899-12-30; this range is 1990 to 2100.
  if (/^\d{5}(\.\d+)?$/.test(text)) {
    const serial = Number(text);
    return serial >= 32874 && serial <= 73415
      ? new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000))
      : undefined;
  }

  match = /^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})(?!\d)/.exec(text);
  if (match) return utcDate(+match[1], +match[2], +match[3]);

  match = NUMERIC_DATE.exec(text);
  if (match) {
    const [first, second] = [+match[1], +match[2]];
    return order === "dmy"
      ? utcDate(+match[3], second, first)
      : utcDate(+match[3], first, second);
  }

  match = /^(\d{1,2})(?:st|nd|rd|th)?[\s\-/.]*([a-z]{3,9})[\s\-/.,]*(\d{4}|\d{2})\b/i.exec(text);
  if (match) return namedDate(match[2], +match[1], +match[3]);
  match = /^([a-z]{3,9})[\s\-/.]*(\d{1,2})(?:st|nd|rd|th)?[\s\-/.,]+(\d{4}|\d{2})\b/i.exec(text);
  if (match) return namedDate(match[1], +match[2], +match[3]);
  return undefined;
}

function namedDate(monthName: string, day: number, year: number) {
  const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
  return month < 0 ? undefined : utcDate(year, month + 1, day);
}

export async function loadImportWorkbook(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) throw new ImportFileError("This file is empty.");

  // Old binary .xls files and password-protected .xlsx files start this way.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new ImportFileError(
      "This is an older .xls file or is password protected. Open it in Excel, save it as .xlsx without a password, and upload it again."
    );
  }

  const workbook = new ExcelJS.Workbook();
  try {
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      await workbook.xlsx.load(buffer);
    } else {
      const text = decodeText(bytes);
      if (text.includes("\0")) throw new Error("binary file");
      await workbook.csv.read(Readable.from([text]), {
        map: (value: unknown) => value,
        parserOptions: { delimiter: detectDelimiter(text) },
      });
    }
  } catch {
    throw new ImportFileError(
      "This file could not be read. Upload an .xlsx or .csv file."
    );
  }
  if (!workbook.worksheets.some((ws) => ws.actualRowCount > 0)) {
    throw new ImportFileError("This file has no data.");
  }
  return workbook;
}

function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function detectDelimiter(text: string) {
  const head = text.split(/\r?\n/, HEADER_SCAN_ROWS).join("\n");
  const count = (delimiter: string) => head.split(delimiter).length;
  return [",", ";", "\t", "|"].reduce((best, d) =>
    count(d) > count(best) ? d : best
  );
}

function columnCount(ws: ExcelJS.Worksheet) {
  return Math.min(ws.columnCount, MAX_COLUMNS);
}

function matchHeaders(ws: ExcelJS.Worksheet, headerRow: number) {
  const columns: ColumnMap = {};
  const uncertain: ImportField[] = [];
  if (headerRow === 0) return { columns, uncertain, exact: 0 };

  const row = ws.getRow(headerRow);
  const headers = Array.from({ length: columnCount(ws) }, (_, i) => ({
    index: i + 1,
    name: normalizeHeader(toText(readCell(row, i + 1))),
  })).filter((h) => h.name);
  const used = new Set<number>();
  let exact = 0;

  for (const { key } of IMPORT_FIELDS) {
    const names = HEADER_NAMES[key];
    const found = headers
      .filter((h) => !used.has(h.index) && names.includes(h.name))
      .sort((a, b) => names.indexOf(a.name) - names.indexOf(b.name));
    if (!found.length) continue;
    columns[key] = found[0].index;
    used.add(found[0].index);
    exact++;
    if (found.length > 1) uncertain.push(key);
  }

  for (const { key, required } of IMPORT_FIELDS) {
    if (!required || columns[key]) continue;
    // A lone "Company" column is more likely the customer than the biller.
    const found = headers.find(
      (h) =>
        (!used.has(h.index) || (key === "customer" && h.index === columns.company)) &&
        HEADER_FUZZY[key]?.test(h.name)
    );
    if (!found) continue;
    if (found.index === columns.company) delete columns.company;
    columns[key] = found.index;
    used.add(found.index);
    uncertain.push(key);
  }
  return { columns, uncertain, exact };
}

function detectHeaderRow(ws: ExcelJS.Worksheet) {
  let best = { row: 0, score: 0 };
  for (let r = 1; r <= Math.min(ws.rowCount, HEADER_SCAN_ROWS); r++) {
    const { columns, exact } = matchHeaders(ws, r);
    const score = Object.keys(columns).length + exact;
    if (score > best.score) best = { row: r, score };
  }
  // One matching word is as likely a title ("Outstanding") as a header.
  if (best.score >= 3) return best;

  let widest = { row: 1, cells: 0 };
  for (let r = 1; r <= Math.min(ws.rowCount, HEADER_SCAN_ROWS); r++) {
    const cells = ws.getRow(r).actualCellCount;
    if (cells > widest.cells) widest = { row: r, cells };
  }
  return { row: widest.row, score: best.score };
}

function detectDateOrder(ws: ExcelJS.Worksheet, headerRow: number, column?: number) {
  let dayFirst = 0;
  let monthFirst = 0;
  let unclear = 0;
  for (let r = headerRow + 1; column && r <= ws.rowCount; r++) {
    const value = readCell(ws.getRow(r), column);
    const match = typeof value === "string" && NUMERIC_DATE.exec(value.trim());
    if (!match) continue;
    if (+match[1] > 12) dayFirst++;
    else if (+match[2] > 12) monthFirst++;
    else if (match[1] !== match[2]) unclear++;
  }
  const order: DateOrder = monthFirst > dayFirst ? "mdy" : "dmy";
  const ambiguous =
    (dayFirst > 0 && monthFirst > 0) ||
    (dayFirst === 0 && monthFirst === 0 && unclear > 0);
  return { order, ambiguous };
}

/** Fills in whatever the caller did not choose. */
export function resolveMapping(wb: ExcelJS.Workbook, input: ImportMapping = {}) {
  const reasons: string[] = [];
  let sheetIndex = input.sheetIndex;
  if (sheetIndex == null) {
    const scores = wb.worksheets.map((ws) => detectHeaderRow(ws).score);
    sheetIndex = scores.indexOf(Math.max(...scores));
    const importable = wb.worksheets.filter((ws) => {
      const { columns } = matchHeaders(ws, detectHeaderRow(ws).row);
      return IMPORT_FIELDS.every((f) => !f.required || columns[f.key]);
    });
    if (importable.length > 1) {
      reasons.push("More than one sheet looks like an invoice list. Only the selected sheet is imported.");
    }
  }
  const ws = wb.worksheets[sheetIndex];
  if (!ws) throw new ImportFileError("That sheet is not in this file.");

  const headerRow = input.headerRow ?? detectHeaderRow(ws).row;
  const detected = matchHeaders(ws, headerRow);
  const columns: ColumnMap = input.columns ?? detected.columns;
  if (!input.columns) {
    const labels = IMPORT_FIELDS.filter((f) => detected.uncertain.includes(f.key));
    if (labels.length) {
      reasons.push(`Check these columns: ${labels.map((f) => f.label).join(", ")}.`);
    }
  }

  const dates = detectDateOrder(ws, headerRow, columns.invoiceDate);
  if (dates.ambiguous) {
    reasons.push("Dates such as 03/04/2026 could be read two ways. Make sure the date order is right.");
  }

  const mapping: Required<ImportMapping> = {
    sheetIndex,
    headerRow,
    columns,
    dateOrder: input.dateOrder ?? dates.order,
    fillDownCustomer: input.fillDownCustomer ?? false,
  };
  const missing = IMPORT_FIELDS.filter((f) => f.required && !columns[f.key]).map(
    (f) => f.key
  );
  return { ws, mapping, missing, reasons };
}

const TOTAL_LABEL = /^(grand |sub[ -]?)?totals?:?$|\btotal:?$/i;

export function parseRows(ws: ExcelJS.Worksheet, mapping: Required<ImportMapping>) {
  const { columns, headerRow, dateOrder, fillDownCustomer } = mapping;
  const rows: ParsedDebtorsRow[] = [];
  let currentCustomer = "";

  ws.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRow) return;
    const text = (field: ImportField) => toText(readCell(row, columns[field]));

    const ownCustomer = text("customer");
    const invoiceNumber = text("invoiceNumber") || undefined;
    const dateValue = readCell(row, columns.invoiceDate);
    const hasInvoice = Boolean(invoiceNumber || toText(dateValue));

    // Spacer rows, totals and, in grouped reports, customer heading rows.
    if (!hasInvoice && (!ownCustomer || TOTAL_LABEL.test(ownCustomer))) return;
    if (fillDownCustomer) {
      if (ownCustomer) currentCustomer = ownCustomer;
      if (!hasInvoice) return;
    }

    const rawCustomerText = ownCustomer || (fillDownCustomer ? currentCustomer : "");
    const invoiceDate = parseDate(dateValue, dateOrder);
    const amount = parseAmount(readCell(row, columns.amount));

    let validationError: string | undefined;
    if (!rawCustomerText) validationError = "Missing customer";
    else if (!invoiceNumber) validationError = "Missing invoice number";
    else if (amount == null) validationError = "Invalid amount";
    else if (!invoiceDate) validationError = "Invalid invoice date";

    rows.push({
      rowIndex: rowNumber,
      salesCategory: text("salesCategory") || undefined,
      companyText: text("company") || undefined,
      rawCustomerText,
      invoiceNumber,
      invoiceDate,
      amount,
      remarks: text("remarks") || undefined,
      daysOverdue: parseAmount(readCell(row, columns.daysOverdue)),
      isValid: !validationError,
      validationError,
    });
  });
  return rows;
}

function countRepeatedInvoices(rows: ParsedDebtorsRow[]) {
  const keys = rows.map((r) => `${r.rawCustomerText}::${r.invoiceNumber}`);
  return keys.length - new Set(keys).size;
}

function columnLetter(index: number): string {
  const rest = Math.floor((index - 1) / 26);
  return (rest ? columnLetter(rest) : "") + String.fromCharCode(65 + ((index - 1) % 26));
}

/** Resolves the mapping, parses the sheet, and lists anything worth checking. */
export function analyzeImport(wb: ExcelJS.Workbook, input?: ImportMapping) {
  const { ws, mapping, missing, reasons } = resolveMapping(wb, input);
  const rows = missing.length ? [] : parseRows(ws, mapping);
  const valid = rows.filter((r) => r.isValid);
  const invalid = rows.filter((r) => !r.isValid);

  if (missing.length) {
    reasons.unshift("Some required columns were not recognised. Choose them below.");
  } else if (!valid.length) {
    reasons.push("No rows can be imported with these settings.");
  }
  if (invalid.length) {
    reasons.push(`${invalid.length} row(s) will be skipped because of missing or unreadable values.`);
  }
  const repeated = countRepeatedInvoices(valid);
  if (repeated) {
    reasons.push(`${repeated} row(s) repeat an invoice number for the same customer. Only the last amount is kept; amounts are not added together.`);
  }

  const scanned = Math.min(ws.rowCount, HEADER_SCAN_ROWS);
  const header = mapping.headerRow ? ws.getRow(mapping.headerRow) : undefined;
  const preview: ImportPreview = {
    sheets: wb.worksheets.map((s) => s.name),
    headerRowOptions: Array.from({ length: scanned }, (_, i) => {
      const cells = Array.from({ length: columnCount(ws) }, (_, c) =>
        toText(readCell(ws.getRow(i + 1), c + 1))
      ).filter(Boolean);
      return { row: i + 1, text: cells.join(" · ").slice(0, 80) };
    }).filter((o) => o.text || o.row === mapping.headerRow),
    columns: Array.from({ length: columnCount(ws) }, (_, i) => {
      const index = i + 1;
      let sample = "";
      const last = Math.min(ws.rowCount, mapping.headerRow + 50);
      for (let r = mapping.headerRow + 1; r <= last && !sample; r++) {
        sample = toText(readCell(ws.getRow(r), index)).slice(0, 30);
      }
      const name = header ? toText(readCell(header, index)) : "";
      return {
        index,
        label: `${columnLetter(index)}${name ? `: ${name}` : ""}`,
        sample,
        named: Boolean(name),
      };
    })
      .filter((c) => c.named || c.sample)
      .map(({ index, label, sample }) => ({ index, label, sample })),
    mapping,
    missing,
    reviewReasons: reasons,
    totals: {
      valid: valid.length,
      invalid: invalid.length,
      amount: valid.reduce((sum, r) => sum + r.amount!, 0),
    },
    problems: invalid
      .slice(0, 10)
      .map((r) => ({ rowIndex: r.rowIndex, error: r.validationError! })),
    sampleRows: valid.slice(0, 5).map((r) => ({
      rowIndex: r.rowIndex,
      customer: r.rawCustomerText,
      invoiceNumber: r.invoiceNumber!,
      invoiceDate: r.invoiceDate!.toISOString().slice(0, 10),
      amount: r.amount!,
    })),
  };
  return { rows, preview };
}
