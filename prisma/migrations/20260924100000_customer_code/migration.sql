-- AlterTable
ALTER TABLE "customers" ADD COLUMN "code" TEXT;

-- Backfill short codes from id hash
UPDATE "customers"
SET "code" = 'CUS-' || upper(substr(md5("id"::text), 1, 6))
WHERE "code" IS NULL;

-- Ensure uniqueness on rare collisions
DO $$
DECLARE
  r RECORD;
  n INT;
  candidate TEXT;
BEGIN
  FOR r IN SELECT id, code FROM customers LOOP
    n := 0;
    candidate := r.code;
    WHILE EXISTS (
      SELECT 1 FROM customers c WHERE c.code = candidate AND c.id <> r.id
    ) LOOP
      n := n + 1;
      candidate := 'CUS-' || upper(substr(md5(r.id::text || n::text), 1, 6));
    END LOOP;
    IF candidate <> r.code THEN
      UPDATE customers SET code = candidate WHERE id = r.id;
    END IF;
  END LOOP;
END $$;

ALTER TABLE "customers" ALTER COLUMN "code" SET NOT NULL;

CREATE UNIQUE INDEX "customers_code_key" ON "customers"("code");
CREATE INDEX "customers_name_idx" ON "customers"("name");
CREATE INDEX "invoices_invoiceNumber_idx" ON "invoices"("invoiceNumber");
