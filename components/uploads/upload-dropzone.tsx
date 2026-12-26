"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";

import { InlineAlert } from "@/components/shared/inline-alert";
import { Spinner } from "@/components/ui/spinner";
import { ColumnMapper } from "@/components/uploads/column-mapper";
import type { ImportMapping, ImportPreview } from "@/lib/excel/fields";
import { postImport } from "@/lib/uploads/post-import";

export type UploadDropzoneProps = {
  className?: string;
};

export function UploadDropzone({ className }: UploadDropzoneProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [review, setReview] = useState<{
    file: File;
    preview: ImportPreview;
  } | null>(null);

  const importFile = useCallback(
    async (file: File, mapping: ImportMapping) => {
      const { batchId } = await postImport<{ batchId: string }>(
        "/api/uploads",
        file,
        mapping
      );
      router.push(`/dashboard/uploads/${batchId}`);
    },
    [router]
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[], rejections: FileRejection[]) => {
      const file = acceptedFiles[0];
      if (!file) {
        if (rejections.length) setError("Upload one .xlsx or .csv file.");
        return;
      }

      setLoading(true);
      setError("");
      try {
        const { preview } = await postImport<{ preview: ImportPreview }>(
          "/api/uploads/preview",
          file
        );
        if (preview.reviewReasons.length) setReview({ file, preview });
        else await importFile(file, preview.mapping);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setLoading(false);
      }
    },
    [importFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: loading,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel.sheet.macroEnabled.12": [".xlsm"],
      "text/csv": [".csv"],
    },
  });

  if (review) {
    return (
      <div className={className}>
        <ColumnMapper
          file={review.file}
          initialPreview={review.preview}
          onImport={(mapping) => importFile(review.file, mapping)}
          onCancel={() => setReview(null)}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={`macos-group flex min-h-[220px] cursor-pointer flex-col items-center justify-center px-6 py-10 text-center transition-colors ${
          isDragActive
            ? "bg-[var(--brand-soft-blue)]"
            : "hover:bg-[var(--brand-surface-soft)]"
        }`}
      >
        <input {...getInputProps()} />
        <span className="macos-icon-tile" data-tone="blue" aria-hidden>
          <Upload className="h-4 w-4" />
        </span>
        <p className="mt-3 text-[14px] font-semibold tracking-[-0.02em] text-foreground">
          {isDragActive
            ? "Drop file here"
            : "Drop an Excel or CSV file"}
        </p>
        <p className="mt-1 text-[12px] text-[var(--brand-text-soft)]">
          Any column layout works. Or click to browse
        </p>
        {loading ? (
          <div className="mt-4 flex items-center justify-center gap-2 text-[13px] text-primary">
            <Spinner /> Uploading…
          </div>
        ) : null}
      </div>
      {error ? (
        <div className="mt-3">
          <InlineAlert
            title="Error"
            description={error}
            variant="destructive"
          />
        </div>
      ) : null}
    </div>
  );
}
