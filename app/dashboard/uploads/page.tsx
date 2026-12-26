import { AppShell } from "@/components/app/app-shell";
import { UploadDropzone } from "@/components/uploads/upload-dropzone";

export default function UploadsPage() {
  return (
    <AppShell
      title="Uploads"
      description="Import outstanding invoices from Excel or CSV"
    >
      <UploadDropzone />
    </AppShell>
  );
}
