/*
  Warnings:

  - A unique constraint covering the columns `[customerId,phoneNumber]` on the table `customer_contacts` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "includeInReminder" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "paymentInstructions" TEXT;

-- DropEnum
DROP TYPE "SettlementCandidateStatus";

-- CreateIndex
CREATE INDEX "customer_aliases_normalized_idx" ON "customer_aliases"("normalized");

-- CreateIndex
CREATE INDEX "customer_contacts_phoneNumber_idx" ON "customer_contacts"("phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "customer_contacts_customerId_phoneNumber_key" ON "customer_contacts"("customerId", "phoneNumber");

-- CreateIndex
CREATE INDEX "invoices_status_includeInReminder_idx" ON "invoices"("status", "includeInReminder");

-- CreateIndex
CREATE INDEX "reminder_logs_customerId_createdAt_idx" ON "reminder_logs"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "upload_rows_uploadBatchId_isMatched_idx" ON "upload_rows"("uploadBatchId", "isMatched");
