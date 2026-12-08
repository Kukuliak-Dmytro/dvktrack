import { Hono } from "hono";
import { dbMiddleware } from "./middleware/db";
import { authRoute } from "./routes/auth";
import { goalsRoute } from "./routes/goals";
import { dashboardRoute } from "./routes/dashboard";
import { ingredientsRoute } from "./routes/ingredients";
import { recipesRoute } from "./routes/recipes";
import { foodLogRoute } from "./routes/food-log";
import { storageRoute } from "./routes/storage";
import { aiRoute } from "./routes/ai";
import type { AppEnv } from "./types";

const app = new Hono<AppEnv>().basePath("/api");

const routes = app
  .get("/health", async (context) => {
    const result = await context.env.DB.prepare("SELECT 1 as ok").first<{ ok: number }>();
    return context.json({
      status: "ok",
      runtime: "cloudflare-workers",
      db: result?.ok === 1 ? "connected" : "error",
    });
  })
  .use("*", dbMiddleware)
  .route("/auth", authRoute)
  .route("/goals", goalsRoute)
  .route("/dashboard", dashboardRoute)
  .route("/ingredients", ingredientsRoute)
  .route("/recipes", recipesRoute)
  .route("/food-log", foodLogRoute)
  .route("/storage", storageRoute)
  .route("/ai", aiRoute);

export type AppType = typeof routes;
export default app;
