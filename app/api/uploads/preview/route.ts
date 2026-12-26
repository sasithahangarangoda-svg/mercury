import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { analyzeImport, ImportFileError } from "@/lib/excel/parse-debtors";
import { readImportRequest } from "@/lib/excel/read-import-request";

/** Reports how a file would be imported, without saving anything. */
export async function POST(req: Request) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { workbook, mapping } = await readImportRequest(req);
    const { preview } = analyzeImport(workbook, mapping);
    return NextResponse.json({ preview });
  } catch (err) {
    if (err instanceof ImportFileError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("POST /api/uploads/preview", err);
    return NextResponse.json({ error: "Could not read this file" }, { status: 500 });
  }
}
