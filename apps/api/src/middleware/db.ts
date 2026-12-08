import { createMiddleware } from "hono/factory";
import { createDb } from "../lib/db";
import type { AppEnv } from "../types";

export const dbMiddleware = createMiddleware<AppEnv>(async (context, next) => {
  context.set("db", createDb(context.env.DB));
  await next();
});
