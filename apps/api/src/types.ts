import type { PrismaClient } from "./generated/prisma";

export interface ApiBindings {
  DB: D1Database;
  BUCKET: R2Bucket;
  AUTH_SECRET: string;
  GEMINI_API_KEY: string;
  GEMINI_MODEL: string;
  GEMINI_TRANSCRIBE_MODEL: string;
}

export type AppVariables = {
  db: PrismaClient;
  userId: string;
};

export type AppEnv = {
  Bindings: ApiBindings;
  Variables: AppVariables;
};
