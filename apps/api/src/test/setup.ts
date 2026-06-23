import { execSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from "@testcontainers/postgresql";
import {
  RedisContainer,
  type StartedRedisContainer,
} from "@testcontainers/redis";
import { PrismaClient } from "@prisma/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../../..");

let postgres: StartedPostgreSqlContainer | null = null;
let redis: StartedRedisContainer | null = null;
let prisma: PrismaClient | null = null;

function pushSchema(databaseUrl: string) {
  execSync("npx prisma db push --skip-generate", {
    cwd: rootDir,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
}

export async function setupTestEnvironment() {
  const existingDb = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  const existingRedis = process.env.TEST_REDIS_URL ?? process.env.REDIS_URL;

  if (existingDb && existingRedis) {
    process.env.DATABASE_URL = existingDb;
    process.env.REDIS_URL = existingRedis;
    pushSchema(existingDb);
    prisma = new PrismaClient({ datasources: { db: { url: existingDb } } });
    return { prisma, databaseUrl: existingDb, redisUrl: existingRedis };
  }

  try {
    postgres = await new PostgreSqlContainer("postgres:16-alpine")
      .withDatabase("opensub_test")
      .withUsername("opensub")
      .withPassword("opensub")
      .start();

    redis = await new RedisContainer("redis:7-alpine").start();

    const databaseUrl = postgres.getConnectionUri();
    process.env.DATABASE_URL = databaseUrl;
    process.env.REDIS_URL = redis.getConnectionUrl();

    pushSchema(databaseUrl);

    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    return { prisma, databaseUrl, redisUrl: process.env.REDIS_URL };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("container runtime")) {
      throw new Error(
        "INTEGRATION_SKIP: Docker is required for integration tests. " +
          "Start Docker or set TEST_DATABASE_URL and TEST_REDIS_URL.",
      );
    }
    throw err;
  }
}

export async function teardownTestEnvironment() {
  await prisma?.$disconnect();
  await postgres?.stop();
  await redis?.stop();
  prisma = null;
  postgres = null;
  redis = null;
}

export function getTestPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error("Test environment not initialized");
  }
  return prisma;
}

export function isIntegrationSkipError(err: unknown): boolean {
  return (
    err instanceof Error && err.message.startsWith("INTEGRATION_SKIP:")
  );
}
