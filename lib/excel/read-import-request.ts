import { importMappingSchema, type ImportMapping } from "@/lib/excel/fields";
import { ImportFileError, loadImportWorkbook } from "@/lib/excel/parse-debtors";

/** Reads the `file` and optional `mapping` (JSON) fields of an import form. */
export async function readImportRequest(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ImportFileError("Choose a file to upload.");

  let mapping: ImportMapping | undefined;
  const rawMapping = form.get("mapping");
  if (typeof rawMapping === "string") {
    try {
      mapping = importMappingSchema.parse(JSON.parse(rawMapping));
    } catch {
      throw new ImportFileError("The column settings are not valid.");
    }
  }
  return { file, mapping, workbook: await loadImportWorkbook(await file.arrayBuffer()) };
}
