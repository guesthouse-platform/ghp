import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import { beforeAll, beforeEach, afterAll } from 'vitest';
import { Prisma } from '@prisma/client';
import { prisma } from '../src/prisma';

loadEnv({ path: '.env.test', override: true });

function getTableNames(): string[] {
  return Prisma.dmmf.datamodel.models.map((m) => m.dbName ?? m.name);
}

async function truncateAll(): Promise<void> {
  const tables = getTableNames();
  if (tables.length === 0) return;
  const quoted = tables.map((t) => `"${t}"`).join(', ');
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${quoted} RESTART IDENTITY CASCADE;`,
  );
}

beforeAll(async () => {
  if (!process.env.DATABASE_URL?.endsWith('/ghp_test')) {
    throw new Error(
      `Refusing to run tests against DATABASE_URL=${process.env.DATABASE_URL}. Expected the URL to end with /ghp_test.`,
    );
  }
  await prisma.$connect();
});

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await prisma.$disconnect();
});
