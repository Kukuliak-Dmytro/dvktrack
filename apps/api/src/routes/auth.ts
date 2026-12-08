import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { LoginSchema, RegisterSchema } from "@dvktrack/shared/schemas";
import {
  AUTH_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} from "../lib/auth";
import type { AppEnv } from "../types";

function isSecureRequest(url: string): boolean {
  return url.startsWith("https://");
}

export const authRoute = new Hono<AppEnv>()
  .post("/register", zValidator("json", RegisterSchema), async (context) => {
    const { email: rawEmail, password, name } = context.req.valid("json");
    const email = rawEmail.toLowerCase();
    const db = context.var.db;

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return context.json({ error: "User with this email already exists" }, 409);
    }

    const passwordHash = await hashPassword(password);
    const newUser = await db.user.create({
      data: {
        email,
        passwordHash,
        name: name && name.length > 0 ? name : null,
      },
      select: { id: true, email: true, name: true },
    });

    await db.dailyGoal.create({
      data: {
        userId: newUser.id,
        goalType: "WEIGHT_LOSS",
        calories: 2000,
        maintenanceCalories: 2850,
        protein: 120,
        carbs: 220,
        fat: 65,
        fiber: 30,
      },
    });

    const token = await signToken(newUser.id, context.env.AUTH_SECRET);
    setCookie(context, AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isSecureRequest(context.req.url),
      sameSite: "Lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return context.json({ user: newUser }, 201);
  })
  .post("/login", zValidator("json", LoginSchema), async (context) => {
    const { email: rawEmail, password } = context.req.valid("json");
    const email = rawEmail.toLowerCase();
    const db = context.var.db;

    const user = await db.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return context.json({ error: "Invalid email or password" }, 401);
    }

    const token = await signToken(user.id, context.env.AUTH_SECRET);
    setCookie(context, AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isSecureRequest(context.req.url),
      sameSite: "Lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return context.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  })
  .post("/logout", (context) => {
    deleteCookie(context, AUTH_COOKIE_NAME, { path: "/" });
    return context.json({ success: true });
  })
  .get("/me", async (context) => {
    const token = getCookie(context, AUTH_COOKIE_NAME);
    if (!token) {
      return context.json({ user: null });
    }

    const userId = await verifyToken(token, context.env.AUTH_SECRET);
    if (!userId) {
      return context.json({ user: null });
    }

    const user = await context.var.db.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    return context.json({ user });
  });
