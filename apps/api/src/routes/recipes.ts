import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  CreateRecipeSchema,
  RecipeQuerySchema,
  UpdateRecipeSchema,
} from "@dvktrack/shared/schemas";
import { calculateRecipeNutritionData } from "@dvktrack/shared/calculations";
import { optionalAuth, requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

const RECIPE_INGREDIENT_SELECT = {
  id: true,
  name: true,
  caloriesPer100g: true,
  proteinPer100g: true,
  carbsPer100g: true,
  fatPer100g: true,
  fiberPer100g: true,
  category: true,
} as const;

const VALID_PRISMA_SORT_FIELDS = new Set([
  "name",
  "description",
  "servings",
  "cookingTime",
  "cookedWeightGrams",
  "status",
  "rating",
  "isFavorite",
  "createdAt",
  "updatedAt",
]);

export const recipesRoute = new Hono<AppEnv>()
  .get("/", optionalAuth, zValidator("query", RecipeQuerySchema), async (context) => {
    const query = context.req.valid("query");
    const userId = context.var.userId;
    const db = context.var.db;

    const ingredientIds = query.ingredients
      ? query.ingredients.split(",").map((id) => id.trim()).filter(Boolean)
      : [];

    const userFilter = userId
      ? { OR: [{ userId }, { userId: null }] }
      : { userId: null };

    const where = {
      ...userFilter,
      ...(query.status ? { status: query.status } : {}),
      ...(query.isFavorite !== undefined ? { isFavorite: query.isFavorite } : {}),
      ...(ingredientIds.length > 0
        ? {
            ingredients: {
              some: { ingredientId: { in: ingredientIds } },
            },
          }
        : {}),
    };

    const rawSortBy = context.req.query("sortBy");
    const sortOrder = query.sortOrder ?? "desc";
    const orderBy =
      rawSortBy && VALID_PRISMA_SORT_FIELDS.has(rawSortBy)
        ? { [rawSortBy]: sortOrder }
        : { createdAt: "desc" as const };

    let recipes = await db.recipe.findMany({
      where,
      include: {
        ingredients: {
          include: { ingredient: { select: RECIPE_INGREDIENT_SELECT } },
        },
      },
      orderBy,
    });

    const search = query.search?.trim().toLowerCase();
    if (search) {
      recipes = recipes.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          (r.description?.toLowerCase().includes(search) ?? false)
      );
    }

    const totalRecipes = recipes.length;

    recipes = recipes.filter((recipe) => {
      const nutrition = calculateRecipeNutritionData(recipe);
      if (query.minCalories !== undefined && nutrition.calories < query.minCalories) return false;
      if (query.maxCalories !== undefined && nutrition.calories > query.maxCalories) return false;
      if (query.minCarbs !== undefined && nutrition.carbs < query.minCarbs) return false;
      if (query.maxCarbs !== undefined && nutrition.carbs > query.maxCarbs) return false;
      if (query.minProtein !== undefined && nutrition.protein < query.minProtein) return false;
      if (query.maxProtein !== undefined && nutrition.protein > query.maxProtein) return false;
      if (query.minFat !== undefined && nutrition.fat < query.minFat) return false;
      if (query.maxFat !== undefined && nutrition.fat > query.maxFat) return false;
      if (query.minFiber !== undefined && nutrition.fiber < query.minFiber) return false;
      if (query.maxFiber !== undefined && nutrition.fiber > query.maxFiber) return false;
      return true;
    });

    if (rawSortBy && ["calories", "carbs", "protein", "fat", "fiber"].includes(rawSortBy)) {
      const field = rawSortBy as "calories" | "carbs" | "protein" | "fat" | "fiber";
      recipes.sort((a, b) => {
        const valA = calculateRecipeNutritionData(a)[field];
        const valB = calculateRecipeNutritionData(b)[field];
        return sortOrder === "asc" ? valA - valB : valB - valA;
      });
    }

    return context.json({ data: recipes, totalRecipes });
  })
  .post("/", requireAuth, zValidator("json", CreateRecipeSchema), async (context) => {
    const data = context.req.valid("json");
    const recipe = await context.var.db.recipe.create({
      data: {
        userId: context.var.userId,
        name: data.name,
        description: data.description,
        instructions: data.instructions,
        servings: data.servings,
        cookingTime: data.cookingTime,
        cookedWeightGrams: data.cookedWeightGrams,
        status: data.status || "RECENT",
        rating: data.rating,
        isFavorite: data.isFavorite ?? false,
        ingredients: {
          create: data.ingredients.map((item) => ({
            ingredientId: item.ingredientId,
            quantityGrams: item.quantityGrams,
          })),
        },
      },
      include: {
        ingredients: {
          include: { ingredient: { select: RECIPE_INGREDIENT_SELECT } },
        },
      },
    });
    return context.json(recipe, 201);
  })
  .get("/:id", async (context) => {
    const id = context.req.param("id");
    const recipe = await context.var.db.recipe.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: {
            ingredient: {
              select: {
                ...RECIPE_INGREDIENT_SELECT,
                isCustom: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!recipe) {
      return context.json({ error: "Recipe not found" }, 404);
    }
    return context.json(recipe);
  })
  .patch("/:id", requireAuth, zValidator("json", UpdateRecipeSchema), async (context) => {
    const id = context.req.param("id");
    const data = context.req.valid("json");
    const existing = await context.var.db.recipe.findUnique({ where: { id } });
    if (!existing) {
      return context.json({ error: "Recipe not found" }, 404);
    }

    const recipe = await context.var.db.recipe.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.instructions !== undefined && { instructions: data.instructions }),
        ...(data.servings && { servings: data.servings }),
        ...(data.cookingTime !== undefined && { cookingTime: data.cookingTime }),
        ...(data.cookedWeightGrams !== undefined && { cookedWeightGrams: data.cookedWeightGrams }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.rating !== undefined && { rating: data.rating }),
        ...(data.isFavorite !== undefined && { isFavorite: data.isFavorite }),
        ...(data.ingredients && {
          ingredients: {
            deleteMany: {},
            create: data.ingredients.map((item) => ({
              ingredientId: item.ingredientId,
              quantityGrams: item.quantityGrams,
            })),
          },
        }),
      },
      include: {
        ingredients: {
          include: { ingredient: { select: RECIPE_INGREDIENT_SELECT } },
        },
      },
    });
    return context.json(recipe);
  })
  .delete("/:id", requireAuth, async (context) => {
    const id = context.req.param("id");
    const existing = await context.var.db.recipe.findUnique({ where: { id } });
    if (!existing) {
      return context.json({ error: "Recipe not found" }, 404);
    }
    const recipe = await context.var.db.recipe.delete({ where: { id } });
    return context.json(recipe);
  });
