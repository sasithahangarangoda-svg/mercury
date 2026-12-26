"use client";

import type { ReactNode } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "cn";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowId: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  onRowClick?: (row: T) => void;
  selectedRowId?: string | null;
  /** When true, skip outer panel — parent provides browser chrome */
  embedded?: boolean;
};

export function DataTable<T>({
  columns,
  data,
  getRowId,
  emptyTitle = "Nothing here",
  emptyDescription,
  className,
  onRowClick,
  selectedRowId,
  embedded = false,
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        className={embedded ? "rounded-none border-0 shadow-none" : undefined}
      />
    );
  }

  return (
    <div
      className={cn(
        embedded ? "overflow-hidden" : "macos-panel overflow-hidden",
        className
      )}
    >
      <Table>
        <TableHeader className="border-b border-[var(--brand-line)] bg-[var(--brand-surface-soft)]">
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={column.id}
                className={cn(
                  "h-9 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--brand-text-soft)]",
                  column.headerClassName
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => {
            const id = getRowId(row);
            const selected = selectedRowId === id;
            return (
              <TableRow
                key={id}
                data-state={selected ? "selected" : undefined}
                className={cn(
                  "border-b border-[var(--brand-line)] last:border-0 transition-colors hover:bg-[var(--brand-surface-soft)]",
                  onRowClick && "cursor-pointer",
                  selected && "bg-[var(--brand-soft-blue)]"
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <TableCell
                    key={column.id}
                    className={cn("px-4 py-2.5 text-[13px]", column.className)}
                  >
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
