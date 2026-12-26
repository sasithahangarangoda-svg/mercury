import { prisma } from "@/lib/prisma";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCustomerCode() {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]!;
  }
  return `CUS-${out}`;
}

export async function allocateCustomerCode() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const code = generateCustomerCode();
    const exists = await prisma.customer.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  throw new Error("Could not allocate customer code");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function resolveCustomerIdByRef(ref: string) {
  const value = ref.trim();
  if (!value) return null;

  if (UUID_RE.test(value)) {
    const byId = await prisma.customer.findUnique({
      where: { id: value },
      select: { id: true },
    });
    return byId?.id ?? null;
  }

  const code = value.toUpperCase().startsWith("CUS-")
    ? value.toUpperCase()
    : `CUS-${value.toUpperCase()}`;

  const byCode = await prisma.customer.findUnique({
    where: { code },
    select: { id: true },
  });
  return byCode?.id ?? null;
}
