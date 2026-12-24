import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

declare global {
  // eslint-disable-next-line no-var
  var _prisma: PrismaClient | undefined;
}

export function getPrisma(): PrismaClient {
  if (!global._prisma) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not configured.");
    // pg already treats these modes as verify-full and warns about it on every start.
    const connectionString = url.replace(/sslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
    const adapter = new PrismaPg({ connectionString });
    global._prisma = new PrismaClient({ adapter });
  }
  return global._prisma;
}
