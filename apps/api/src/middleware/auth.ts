import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { AUTH_COOKIE_NAME, verifyToken } from "../lib/auth";
import type { AppEnv } from "../types";

export const requireAuth = createMiddleware<AppEnv>(async (context, next) => {
  const token = getCookie(context, AUTH_COOKIE_NAME);
  if (!token) {
    return context.json({ error: "Unauthorized" }, 401);
  }

  const userId = await verifyToken(token, context.env.AUTH_SECRET);
  if (!userId) {
    return context.json({ error: "Unauthorized" }, 401);
  }

  context.set("userId", userId);
  await next();
});

export const optionalAuth = createMiddleware<AppEnv>(async (context, next) => {
  const token = getCookie(context, AUTH_COOKIE_NAME);
  if (token) {
    const userId = await verifyToken(token, context.env.AUTH_SECRET);
    if (userId) {
      context.set("userId", userId);
    }
  }
  await next();
});
