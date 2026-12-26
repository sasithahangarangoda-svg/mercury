import { prisma } from "@/lib/prisma";
import { normalizeCustomerText } from "@/lib/uploads/normalize";

export async function findCustomerIdForRawText(rawText: string) {
  const alias = await prisma.customerAlias.findUnique({
    where: { rawText },
  });
  if (alias) return alias.customerId;

  const normalized = normalizeCustomerText(rawText);
  const byAliasNorm = await prisma.customerAlias.findFirst({
    where: { normalized },
  });
  if (byAliasNorm) return byAliasNorm.customerId;

  const byName = await prisma.customer.findFirst({
    where: { name: { equals: rawText, mode: "insensitive" } },
  });
  return byName?.id ?? null;
}