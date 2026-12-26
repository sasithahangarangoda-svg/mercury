import { AppShell } from "@/components/app/app-shell";
import { UploadBatchWorkspace } from "@/components/uploads/upload-batch-workspace";

type UploadBatchPageProps = {
  params: Promise<{ id: string }>;
};

export default async function UploadBatchPage({ params }: UploadBatchPageProps) {
  const { id } = await params;

  return (
    <AppShell
      title="Upload batch"
      description="Match customers, commit invoices, review settlements"
    >
      <UploadBatchWorkspace batchId={id} />
    </AppShell>
  );
}
