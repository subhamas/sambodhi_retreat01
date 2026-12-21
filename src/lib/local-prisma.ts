import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as typeof globalThis & {
  localPrisma?: PrismaClient;
};

if (process.env.NODE_ENV !== 'development') {
  throw new Error('The local Prisma database is only available in development.');
}

export const localPrisma =
  globalForPrisma.localPrisma ?? new PrismaClient();

if (process.env.NODE_ENV === 'development') {
  globalForPrisma.localPrisma = localPrisma;
}
