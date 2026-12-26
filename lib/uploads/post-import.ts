import type { ImportMapping } from "@/lib/excel/fields";

/** Browser helper: sends a file and its column mapping to an import endpoint. */
export async function postImport<T>(
  url: string,
  file: File,
  mapping?: ImportMapping
): Promise<T> {
  const body = new FormData();
  body.append("file", file);
  if (mapping) body.append("mapping", JSON.stringify(mapping));

  const response = await fetch(url, { method: "POST", body });
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok || !data) {
    throw new Error(data?.error ?? `Upload failed (${response.status})`);
  }
  return data;
}
