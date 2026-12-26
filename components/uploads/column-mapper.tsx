"use client";

import { useRef, useState } from "react";

import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  IMPORT_FIELDS,
  type ImportField,
  type ImportMapping,
  type ImportPreview,
} from "@/lib/excel/fields";
import { formatRs } from "@/lib/money";
import { postImport } from "@/lib/uploads/post-import";

export type ColumnMapperProps = {
  file: File;
  initialPreview: ImportPreview;
  onImport: (mapping: ImportMapping) => Promise<void>;
  onCancel: () => void;
};

const selectClass =
  "h-8 w-full rounded-[9px] border border-input bg-background px-2 text-[13px] text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";
const labelClass = "grid content-start gap-1 text-[12px] font-medium";

export function ColumnMapper({
  file,
  initialPreview,
  onImport,
  onCancel,
}: ColumnMapperProps) {
  const [preview, setPreview] = useState(initialPreview);
  const [mapping, setMapping] = useState<ImportMapping>(initialPreview.mapping);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  async function update(next: ImportMapping) {
    const request = ++latestRequest.current;
    setMapping(next);
    setChecking(true);
    setError("");
    try {
      const data = await postImport<{ preview: ImportPreview }>(
        "/api/uploads/preview",
        file,
        next
      );
      if (request !== latestRequest.current) return;
      setPreview(data.preview);
      setMapping(data.preview.mapping);
      setChecking(false);
    } catch (err) {
      if (request !== latestRequest.current) return;
      // Fall back to the last settings that were checked.
      setMapping(preview.mapping);
      setChecking(false);
      setError(err instanceof Error ? err.message : "Could not check the file");
    }
  }

  function setColumn(field: ImportField, value: string) {
    void update({
      ...mapping,
      columns: { ...mapping.columns, [field]: value ? Number(value) : undefined },
      // A different date column needs its order detected again.
      ...(field === "invoiceDate" ? { dateOrder: undefined } : {}),
    });
  }

  async function submit() {
    setImporting(true);
    setError("");
    try {
      await onImport(preview.mapping);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setImporting(false);
    }
  }

  const { totals } = preview;
  const canImport =
    !checking && !importing && !preview.missing.length && totals.valid > 0;

  return (
    <div className="space-y-4">
      <div className="macos-browser">
        <div className="macos-browser-toolbar">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold tracking-[-0.02em]">
              {file.name}
            </p>
            <p
              className="mt-0.5 text-[11px] tabular-nums text-[var(--brand-text-soft)]"
              aria-live="polite"
            >
              {checking
                ? "Checking…"
                : `${totals.valid} invoices · ${formatRs(totals.amount)} · ${totals.invalid} skipped`}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={importing}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button type="button" disabled={!canImport} onClick={() => void submit()}>
            {importing ? "Importing…" : "Import"}
          </Button>
        </div>
      </div>

      {error ? (
        <InlineAlert title="Error" description={error} variant="destructive" />
      ) : null}
      {preview.reviewReasons.length ? (
        <InlineAlert
          title="Check before importing"
          description={preview.reviewReasons.join(" ")}
        />
      ) : null}

      <fieldset
        disabled={importing}
        className="macos-panel grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <legend className="sr-only">Column settings</legend>
        {preview.sheets.length > 1 ? (
          <label className={labelClass}>
            Sheet
            <select
              className={selectClass}
              value={mapping.sheetIndex}
              onChange={(e) => void update({ sheetIndex: Number(e.target.value) })}
            >
              {preview.sheets.map((name, index) => (
                <option key={name} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className={labelClass}>
          Header row
          <select
            className={selectClass}
            value={mapping.headerRow}
            onChange={(e) =>
              void update({
                sheetIndex: mapping.sheetIndex,
                headerRow: Number(e.target.value),
              })
            }
          >
            <option value={0}>No header row</option>
            {preview.headerRowOptions.map((option) => (
              <option key={option.row} value={option.row}>
                {option.row}: {option.text}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Order of text dates
          <select
            className={selectClass}
            value={mapping.dateOrder ?? preview.mapping.dateOrder}
            onChange={(e) =>
              void update({
                ...mapping,
                dateOrder: e.target.value === "mdy" ? "mdy" : "dmy",
              })
            }
          >
            <option value="dmy">Day / month / year</option>
            <option value="mdy">Month / day / year</option>
          </select>
        </label>
        {IMPORT_FIELDS.map((field) => {
          const selected = mapping.columns?.[field.key];
          const sample = preview.columns.find((c) => c.index === selected)?.sample;
          return (
            <label key={field.key} className={labelClass}>
              {field.label}
              {field.required ? " (required)" : ""}
              <select
                className={selectClass}
                value={selected ?? ""}
                aria-invalid={field.required && !selected}
                onChange={(e) => setColumn(field.key, e.target.value)}
              >
                <option value="">
                  {field.required ? "Choose a column" : "Not in this file"}
                </option>
                {preview.columns.map((column) => (
                  <option key={column.index} value={column.index}>
                    {column.label}
                  </option>
                ))}
              </select>
              {sample ? (
                <span className="truncate text-[11px] font-normal text-[var(--brand-text-soft)]">
                  e.g. {sample}
                </span>
              ) : null}
            </label>
          );
        })}
        <label className="flex items-center gap-2 text-[12px] font-medium sm:col-span-2 lg:col-span-4">
          <input
            type="checkbox"
            checked={mapping.fillDownCustomer ?? false}
            onChange={(e) =>
              void update({ ...mapping, fillDownCustomer: e.target.checked })
            }
          />
          Customer is listed once, with its invoices in the rows below
        </label>
      </fieldset>

      {preview.sampleRows.length ? (
        <div className="macos-panel overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Row</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.sampleRows.map((row) => (
                <TableRow key={row.rowIndex}>
                  <TableCell>{row.rowIndex}</TableCell>
                  <TableCell>{row.customer}</TableCell>
                  <TableCell>{row.invoiceNumber}</TableCell>
                  <TableCell>{row.invoiceDate}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRs(row.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      {preview.problems.length ? (
        <p className="text-[12px] text-[var(--brand-text-soft)]">
          Skipped:{" "}
          {preview.problems.map((p) => `row ${p.rowIndex} (${p.error})`).join(", ")}
          {totals.invalid > preview.problems.length ? ", and more" : ""}
        </p>
      ) : null}
    </div>
  );
}
