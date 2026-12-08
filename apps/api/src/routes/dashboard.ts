import { Hono } from "hono";
import { optionalAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

export const dashboardRoute = new Hono<AppEnv>()
  .use("*", optionalAuth)
  .get("/", async (context) => {
    const userId = context.var.userId;
    if (!userId) {
      return context.json({ totalRecipes: 0, recentRecipes: [] });
    }

    const db = context.var.db;
    const recipeWhere = { OR: [{ userId }, { userId: null }] };

    const [totalRecipes, recentRecipes] = await Promise.all([
      db.recipe.count({ where: recipeWhere }),
      db.recipe.findMany({
        where: recipeWhere,
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          ingredients: {
            include: { ingredient: true },
          },
        },
      }),
    ]);

    return context.json({ totalRecipes, recentRecipes });
  });
