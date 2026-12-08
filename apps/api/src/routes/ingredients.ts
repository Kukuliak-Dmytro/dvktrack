import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  CreateIngredientSchema,
  IngredientQuerySchema,
  UpdateIngredientSchema,
} from "@dvktrack/shared/schemas";
import { optionalAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

export const ingredientsRoute = new Hono<AppEnv>()
  .use("*", optionalAuth)
  .get("/", zValidator("query", IngredientQuerySchema), async (context) => {
    const query = context.req.valid("query");
    const userId = context.var.userId;
    const db = context.var.db;

    const userFilter = userId
      ? { OR: [{ userId: null }, { userId }] }
      : { userId: null };

    const whereClause = {
      ...userFilter,
      ...(query.minCalories !== undefined || query.maxCalories !== undefined
        ? {
            caloriesPer100g: {
              ...(query.minCalories !== undefined && { gte: query.minCalories }),
              ...(query.maxCalories !== undefined && { lte: query.maxCalories }),
            },
          }
        : {}),
      ...(query.minProtein !== undefined || query.maxProtein !== undefined
        ? {
            proteinPer100g: {
              ...(query.minProtein !== undefined && { gte: query.minProtein }),
              ...(query.maxProtein !== undefined && { lte: query.maxProtein }),
            },
          }
        : {}),
      ...(query.minCarbs !== undefined || query.maxCarbs !== undefined
        ? {
            carbsPer100g: {
              ...(query.minCarbs !== undefined && { gte: query.minCarbs }),
              ...(query.maxCarbs !== undefined && { lte: query.maxCarbs }),
            },
          }
        : {}),
      ...(query.minFat !== undefined || query.maxFat !== undefined
        ? {
            fatPer100g: {
              ...(query.minFat !== undefined && { gte: query.minFat }),
              ...(query.maxFat !== undefined && { lte: query.maxFat }),
            },
          }
        : {}),
    };

    const orderBy = { [query.sortBy ?? "name"]: query.sortOrder ?? "asc" } as const;
    const limit = query.limit ?? 20;
    const search = query.search?.trim().toLowerCase();

    // SQLite/D1 does not support Unicode-aware case-insensitive LIKE for Cyrillic;
    // when searching, filter in JS for exact multilingual case-insensitive matching.
    if (search) {
      const allMatching = await db.ingredient.findMany({
        where: whereClause,
        orderBy,
      });

      const filtered = allMatching.filter(
        (ing) =>
          ing.name.toLowerCase().includes(search) ||
          (ing.category?.toLowerCase().includes(search) ?? false)
      );

      let startIndex = 0;
      if (query.cursor) {
        const cursorIdx = filtered.findIndex((i) => i.id === query.cursor);
        if (cursorIdx !== -1) startIndex = cursorIdx + 1;
      }

      const slice = filtered.slice(startIndex, startIndex + limit + 1);
      const hasMore = slice.length > limit;
      const data = hasMore ? slice.slice(0, limit) : slice;
      const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;

      return context.json({
        data,
        nextCursor,
        hasMore,
        totalIngredients: filtered.length,
      });
    }

    const [ingredients, totalIngredients] = await Promise.all([
      db.ingredient.findMany({
        where: whereClause,
        take: limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
        orderBy,
      }),
      db.ingredient.count({ where: whereClause }),
    ]);

    const hasMore = ingredients.length > limit;
    const data = hasMore ? ingredients.slice(0, limit) : ingredients;
    const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;

    return context.json({
      data,
      nextCursor,
      hasMore,
      totalIngredients,
    });
  })
  .post("/", zValidator("json", CreateIngredientSchema), async (context) => {
    const data = context.req.valid("json");
    const ingredient = await context.var.db.ingredient.create({
      data: {
        userId: context.var.userId || null,
        name: data.name,
        caloriesPer100g: data.caloriesPer100g,
        proteinPer100g: data.proteinPer100g,
        carbsPer100g: data.carbsPer100g,
        fatPer100g: data.fatPer100g,
        fiberPer100g: data.fiberPer100g || 0,
        category: data.category,
        isCustom: true,
      },
    });
    return context.json(ingredient, 201);
  })
  .get("/:id", async (context) => {
    const id = context.req.param("id");
    const ingredient = await context.var.db.ingredient.findUnique({ where: { id } });
    if (!ingredient) {
      return context.json({ error: "Ingredient not found" }, 404);
    }
    return context.json(ingredient);
  })
  .patch("/:id", zValidator("json", UpdateIngredientSchema), async (context) => {
    const id = context.req.param("id");
    const data = context.req.valid("json");
    const existing = await context.var.db.ingredient.findUnique({ where: { id } });
    if (!existing) {
      return context.json({ error: "Ingredient not found" }, 404);
    }
    const ingredient = await context.var.db.ingredient.update({
      where: { id },
      data,
    });
    return context.json(ingredient);
  })
  .delete("/:id", async (context) => {
    const id = context.req.param("id");
    const existing = await context.var.db.ingredient.findUnique({ where: { id } });
    if (!existing) {
      return context.json({ error: "Ingredient not found" }, 404);
    }
    const ingredient = await context.var.db.ingredient.delete({ where: { id } });
    return context.json(ingredient);
  });
