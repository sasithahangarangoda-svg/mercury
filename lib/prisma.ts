import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Supabase (and similar) URLs use sslmode=require. Newer `pg` treats that as
 * verify-full unless uselibpqcompat=true — verify-full fails on their chain.
 */
function connectionStringForPg(raw: string) {
  try {
    const url = new URL(raw);
    const sslmode = url.searchParams.get("sslmode");
    if (
      !sslmode ||
      sslmode === "prefer" ||
      sslmode === "require" ||
      sslmode === "verify-ca"
    ) {
      url.searchParams.set("sslmode", "require");
      url.searchParams.set("uselibpqcompat", "true");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function createPrisma() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL is not set");
  }
  const pool = new Pool({
    connectionString: connectionStringForPg(raw),
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
