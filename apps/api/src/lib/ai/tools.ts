import { tool } from "ai";
import { z } from "zod";
import type { PrismaClient } from "../../generated/prisma";
import type { MealType } from "@dvktrack/shared/schemas";
import {
  calculateRecipeNutritionData,
  calculateCookedNutritionPer100g,
  calculatePortionNutrition,
} from "@dvktrack/shared/calculations";

export function getAgentTools(prisma: PrismaClient, userId: string, options?: { defaultImageUrl?: string | null }) {
  return {
    search_foods: tool({
      description: "РџРѕС€СѓРє РїСЂРѕРґСѓРєС‚С–РІ С‚Р° СЃС‚СЂР°РІ Сѓ Р±Р°Р·С– Р·Р° РЅР°Р·РІРѕСЋ.",
      inputSchema: z.object({
        query: z.string().describe("РќР°Р·РІР° РґР»СЏ РїРѕС€СѓРєСѓ"),
      }),
      execute: async ({ query }: { query: string }) => {
        try {
          const kw = extractSearchKeywords(query);
          const [ingredients, recipes] = await Promise.all([
            prisma.ingredient.findMany({
              where: {
                OR: [
                  { name: { contains: query} },
                  ...kw.map((k) => ({ name: { contains: k } })),
                ],
                AND: [{ OR: [{ userId: null }, { userId }] }],
              },
              take: 8,
              select: {
                id: true,
                name: true,
                caloriesPer100g: true,
                proteinPer100g: true,
                carbsPer100g: true,
                fatPer100g: true,
                fiberPer100g: true,
                category: true,
              },
            }),
            prisma.recipe.findMany({
              where: {
                userId,
                OR: [
                  { name: { contains: query} },
                  ...kw.map((k) => ({ name: { contains: k } })),
                ],
              },
              take: 6,
              include: {
                ingredients: {
                  include: {
                    ingredient: true,
                  },
                },
              },
            }),
          ]);

          const score = (name: string) => {
            const lower = name.toLowerCase();
            let s = 0;
            if (lower === query.toLowerCase()) s += 10;
            if (lower.includes(query.toLowerCase())) s += 5;
            for (const k of kw) {
              if (lower.includes(k)) s += 2;
            }
            return s;
          };

          ingredients.sort((a, b) => score(b.name) - score(a.name));
          recipes.sort((a, b) => score(b.name) - score(a.name));

          return {
            ingredients: ingredients.slice(0, 5).map((ing) => ({
              id: ing.id,
              name: ing.name,
              caloriesPer100g: Number(ing.caloriesPer100g),
              proteinPer100g: Number(ing.proteinPer100g),
              carbsPer100g: Number(ing.carbsPer100g),
              fatPer100g: Number(ing.fatPer100g),
              fiberPer100g: Number(ing.fiberPer100g),
              category: ing.category,
            })),
            recipes: recipes.slice(0, 5).map((r) => {
              const totalNutrition = calculateRecipeNutritionData(r);
              const totalRawWeight = (r.ingredients || []).reduce(
                (sum, i) => sum + Number(i.quantityGrams),
                0
              );
              const cookedWeight = r.cookedWeightGrams ? Number(r.cookedWeightGrams) : totalRawWeight;
              const per100g = cookedWeight > 0
                ? calculateCookedNutritionPer100g(totalNutrition, cookedWeight)
                : totalNutrition;

              return {
                id: r.id,
                name: r.name,
                servings: r.servings,
                cookedWeightGrams: cookedWeight,
                caloriesPer100g: per100g.calories,
                proteinPer100g: per100g.protein,
                fatPer100g: per100g.fat,
                carbsPer100g: per100g.carbs,
                fiberPer100g: per100g.fiber,
              };
            }),
          };
        } catch (error) {
          console.error("search_foods tool error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РІРёРєРѕРЅР°С‚Рё РїРѕС€СѓРє Сѓ Р±Р°Р·С– РґР°РЅРёС…" };
        }
      },
    }),

    get_available_dishes: tool({
      description:
        "РћС‚СЂРёРјСѓС” СЃРїРёСЃРѕРє РїСЂРёРіРѕС‚РѕРІР°РЅРёС… СЃС‚СЂР°РІ С– Р·Р°Р»РёС€РєС–РІ С—Р¶С– РІ С…РѕР»РѕРґРёР»СЊРЅРёРєСѓ (С‰Рѕ Р»РёС€РёР»РѕСЃСЏ, С‰Рѕ С” Р· С—Р¶С–, С‰Рѕ РЅРµ РґРѕС—РІ).",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const recipes = await prisma.recipe.findMany({
            where: {
              userId,
              status: "RECENT",
            },
            include: {
              ingredients: {
                include: {
                  ingredient: true,
                },
              },
            },
            orderBy: { updatedAt: "desc" },
          });

          return {
            count: recipes.length,
            dishes: recipes.map((r) => {
              const totalNutrition = calculateRecipeNutritionData(r);
              const totalRawWeight = (r.ingredients || []).reduce(
                (sum, i) => sum + Number(i.quantityGrams),
                0
              );
              const cookedWeight = r.cookedWeightGrams ? Number(r.cookedWeightGrams) : totalRawWeight;
              const per100g = cookedWeight > 0
                ? calculateCookedNutritionPer100g(totalNutrition, cookedWeight)
                : totalNutrition;

              return {
                id: r.id,
                name: r.name,
                servings: r.servings,
                cookedWeightGrams: cookedWeight,
                caloriesPer100g: per100g.calories,
                proteinPer100g: per100g.protein,
                fatPer100g: per100g.fat,
                carbsPer100g: per100g.carbs,
                fiberPer100g: per100g.fiber,
              };
            }),
          };
        } catch (error) {
          console.error("get_available_dishes error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕС‚СЂРёРјР°С‚Рё СЃРїРёСЃРѕРє РґРѕСЃС‚СѓРїРЅРёС… СЃС‚СЂР°РІ" };
        }
      },
    }),

    create_ingredient: tool({
      description:
        "РЎС‚РІРѕСЂСЋС” РЅРѕРІРёР№ Р±Р°Р·РѕРІРёР№ С–РЅРіСЂРµРґС–С”РЅС‚ Сѓ Р±С–Р±Р»С–РѕС‚РµС†С– РєРѕСЂРёСЃС‚СѓРІР°С‡Р° Р· РІРєР°Р·Р°РЅРЅСЏРј РљР‘Р–Р’ РЅР° 100 РіСЂР°РјС–РІ. Р’РРљР›РРљРђРўР РўР†Р›Р¬РљР РєРѕР»Рё РєРѕСЂРёСЃС‚СѓРІР°С‡ РџР РЇРњРћ РїРѕРїСЂРѕСЃРёРІ СЃС‚РІРѕСЂРёС‚Рё Р°Р±Рѕ РґРѕРґР°С‚Рё РЅРѕРІРёР№ РїСЂРѕРґСѓРєС‚ РґРѕ Р±Р°Р·Рё. Р—Р°Р±РѕСЂРѕРЅРµРЅРѕ РІРёРєР»РёРєР°С‚Рё Р±РµР· РїСЂСЏРјРѕРіРѕ РїСЂРѕС…Р°РЅРЅСЏ РєРѕСЂРёСЃС‚СѓРІР°С‡Р°.",
      inputSchema: z.object({
        name: z.string().describe("РќР°Р·РІР° РїСЂРѕРґСѓРєС‚Сѓ"),
        caloriesPer100g: z.number().describe("РљР°Р»РѕСЂС–Р№РЅС–СЃС‚СЊ РЅР° 100Рі"),
        proteinPer100g: z.number().describe("Р‘С–Р»РєРё РЅР° 100Рі"),
        carbsPer100g: z.number().describe("Р’СѓРіР»РµРІРѕРґРё РЅР° 100Рі"),
        fatPer100g: z.number().describe("Р–РёСЂРё РЅР° 100Рі"),
        fiberPer100g: z.number().optional().default(0).describe("РљР»С–С‚РєРѕРІРёРЅР° РЅР° 100Рі"),
        category: z.string().optional().default("Р†РЅС€Рµ").describe("РљР°С‚РµРіРѕСЂС–СЏ РїСЂРѕРґСѓРєС‚Сѓ"),
      }),
      execute: async (args: {
        name: string;
        caloriesPer100g: number;
        proteinPer100g: number;
        carbsPer100g: number;
        fatPer100g: number;
        fiberPer100g?: number;
        category?: string;
      }) => {
        try {
          const existing = await prisma.ingredient.findFirst({
            where: {
              name: { equals: args.name},
              OR: [{ userId: null }, { userId }],
            },
          });

          if (existing) {
            return {
              id: existing.id,
              name: existing.name,
              created: false,
              message: "РџСЂРѕРґСѓРєС‚ СѓР¶Рµ С–СЃРЅСѓС” РІ Р±Р°Р·С– РґР°РЅРёС…",
            };
          }

          const created = await prisma.ingredient.create({
            data: {
              userId,
              name: args.name,
              caloriesPer100g: args.caloriesPer100g,
              proteinPer100g: args.proteinPer100g,
              carbsPer100g: args.carbsPer100g,
              fatPer100g: args.fatPer100g,
              fiberPer100g: args.fiberPer100g ?? 0,
              category: args.category ?? "Р†РЅС€Рµ",
              isCustom: true,
            },
          });

          return {
            id: created.id,
            name: created.name,
            created: true,
          };
        } catch (error) {
          console.error("create_ingredient tool error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ СЃС‚РІРѕСЂРёС‚Рё С–РЅРіСЂРµРґС–С”РЅС‚" };
        }
      },
    }),
    create_dish: tool({
      description:
        "РЎС‚РІРѕСЂСЋС” РЅРѕРІСѓ СЃС‚СЂР°РІСѓ (СЂРµС†РµРїС‚) Р·С– СЃРїРёСЃРєСѓ С–РЅРіСЂРµРґС–С”РЅС‚С–РІ С‚Р° С„С–РЅР°Р»СЊРЅРѕС— РІР°РіРё РіРѕС‚РѕРІРѕС— СЃС‚СЂР°РІРё (cookedWeightGrams). Р’РёРєРѕСЂРёСЃС‚РѕРІСѓР№ С†РµР№ С–РЅСЃС‚СЂСѓРјРµРЅС‚, РєРѕР»Рё РєРѕСЂРёСЃС‚СѓРІР°С‡ РїСЂРѕСЃРёС‚СЊ СЃС‚РІРѕСЂРёС‚Рё/Р·Р±РµСЂРµРіС‚Рё СЃС‚СЂР°РІСѓ, РґР°С” СЃРїРёСЃРѕРє С–РЅРіСЂРµРґС–С”РЅС‚С–РІ Р°Р±Рѕ РІРєР°Р·СѓС” РІР°РіСѓ РіРѕС‚РѕРІРѕС— СЃС‚СЂР°РІРё.",
      inputSchema: z.object({
        name: z.string().describe("РќР°Р·РІР° СЃС‚СЂР°РІРё"),
        cookedWeightGrams: z
          .number()
          .describe("Р¤С–РЅР°Р»СЊРЅР° РІР°РіР° РіРѕС‚РѕРІРѕС— СЃС‚СЂР°РІРё РІ РіСЂР°РјР°С… РїС–СЃР»СЏ РїСЂРёРіРѕС‚СѓРІР°РЅРЅСЏ"),
        description: z
          .string()
          .optional()
          .describe("РћРїРёСЃ Р°Р±Рѕ СЃРїРѕСЃС–Р± РїСЂРёРіРѕС‚СѓРІР°РЅРЅСЏ"),
        servings: z.number().optional().default(1).describe("РљС–Р»СЊРєС–СЃС‚СЊ РїРѕСЂС†С–Р№"),
        ingredients: z
          .array(
            z.object({
              name: z.string().describe("РќР°Р·РІР° С–РЅРіСЂРµРґС–С”РЅС‚Р°"),
              quantityGrams: z.number().describe("Р’Р°РіР° СЃРёСЂРѕРіРѕ С–РЅРіСЂРµРґС–С”РЅС‚Р° РІ РіСЂР°РјР°С…"),
              ingredientId: z.string().optional().describe("ID С–РЅРіСЂРµРґС–С”РЅС‚Р° Сѓ Р±Р°Р·С– СЏРєС‰Рѕ РІС–РґРѕРјРёР№"),
            })
          )
          .min(1)
          .describe("РЎРїРёСЃРѕРє С–РЅРіСЂРµРґС–С”РЅС‚С–РІ СЃС‚СЂР°РІРё Р· С—С…РЅСЊРѕСЋ СЃРёСЂРѕСЋ РІР°РіРѕСЋ РІ РіСЂР°РјР°С…"),
      }),
      execute: async (args: {
        name: string;
        cookedWeightGrams: number;
        description?: string;
        servings?: number;
        ingredients: Array<{
          name: string;
          quantityGrams: number;
          ingredientId?: string;
        }>;
      }) => {
        try {
          const resolvedIngredients: Array<{
            ingredientId: string;
            quantityGrams: number;
            name: string;
          }> = [];

          for (const item of args.ingredients) {
            let matchedId = item.ingredientId;
            if (!matchedId) {
              const matched = await prisma.ingredient.findFirst({
                where: {
                  OR: [
                    { name: { equals: item.name} },
                    { name: { contains: item.name} },
                  ],
                  AND: [{ OR: [{ userId: null }, { userId }] }],
                },
              });
              if (matched) {
                matchedId = matched.id;
              } else {
                const newIng = await prisma.ingredient.create({
                  data: {
                    userId,
                    name: item.name,
                    caloriesPer100g: 100,
                    proteinPer100g: 5,
                    carbsPer100g: 15,
                    fatPer100g: 2,
                    fiberPer100g: 1,
                    category: "Р†РЅС€Рµ",
                    isCustom: true,
                  },
                });
                matchedId = newIng.id;
              }
            }

            resolvedIngredients.push({
              ingredientId: matchedId,
              quantityGrams: item.quantityGrams,
              name: item.name,
            });
          }

          const recipe = await prisma.recipe.create({
            data: {
              userId,
              name: args.name,
              cookedWeightGrams: args.cookedWeightGrams,
              description: args.description || null,
              servings: args.servings ?? 1,
              ingredients: {
                create: resolvedIngredients.map((ing) => ({
                  ingredientId: ing.ingredientId,
                  quantityGrams: ing.quantityGrams,
                })),
              },
            },
            include: {
              ingredients: {
                include: {
                  ingredient: true,
                },
              },
            },
          });

          const totalNutrition = calculateRecipeNutritionData(recipe);
          const per100g = calculateCookedNutritionPer100g(totalNutrition, args.cookedWeightGrams);
          const totalRawWeight = resolvedIngredients.reduce((sum, i) => sum + i.quantityGrams, 0);

          return {
            id: recipe.id,
            name: recipe.name,
            cookedWeightGrams: args.cookedWeightGrams,
            totalRawWeightGrams: totalRawWeight,
            servings: recipe.servings,
            ingredientsCount: resolvedIngredients.length,
            nutritionPer100g: {
              calories: Math.round(per100g.calories),
              protein: Math.round(per100g.protein * 10) / 10,
              fat: Math.round(per100g.fat * 10) / 10,
              carbs: Math.round(per100g.carbs * 10) / 10,
              fiber: Math.round(per100g.fiber * 10) / 10,
            },
            totalNutrition: {
              calories: Math.round(totalNutrition.calories),
              protein: Math.round(totalNutrition.protein * 10) / 10,
              fat: Math.round(totalNutrition.fat * 10) / 10,
              carbs: Math.round(totalNutrition.carbs * 10) / 10,
              fiber: Math.round(totalNutrition.fiber * 10) / 10,
            },
          };
        } catch (error) {
          console.error("create_dish tool error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ СЃС‚РІРѕСЂРёС‚Рё СЃС‚СЂР°РІСѓ" };
        }
      },
    }),

    log_food_entry: tool({
      description: "Р—Р°РїРёСЃСѓС” СЃРїРѕР¶РёС‚Сѓ С—Р¶Сѓ РєРѕСЂРёСЃС‚СѓРІР°С‡Р° Р·Р° РѕР±СЂР°РЅРёР№ РїСЂРёР№РѕРј С‚Р° РґР°С‚Сѓ.",
      inputSchema: z.object({
        date: z.string().describe("YYYY-MM-DD"),
        mealType: z
          .enum(["BREAKFAST", "SNACK_1", "LUNCH", "SNACK_2", "DINNER"])
          .describe("BREAKFAST | SNACK_1 | LUNCH | SNACK_2 | DINNER"),
        imageUrl: z.string().optional().describe("URL С„РѕС‚РѕРіСЂР°С„С–С— СЃС‚СЂР°РІРё РІ СЃС…РѕРІРёС‰С–"),
        items: z.array(
          z.object({
            name: z.string().describe("РќР°Р·РІР°"),
            weightGrams: z.number().describe("Р’Р°РіР° РІ РіСЂР°РјР°С…"),
            calories: z.number().optional().describe("РљР°Р»РѕСЂС–С—"),
            protein: z.number().optional().describe("Р‘С–Р»РєРё"),
            carbs: z.number().optional().describe("Р’СѓРіР»РµРІРѕРґРё"),
            fat: z.number().optional().describe("Р–РёСЂРё"),
            fiber: z.number().optional().default(0),
            ingredientId: z.string().optional(),
            recipeId: z.string().optional(),
            imageUrl: z.string().optional().describe("URL С„РѕС‚РѕРіСЂР°С„С–С— РґР»СЏ РѕРєСЂРµРјРѕРіРѕ РїСЂРѕРґСѓРєС‚Сѓ"),
          })
        ),
      }),
      execute: async (args: {
        date: string;
        mealType: "BREAKFAST" | "SNACK_1" | "LUNCH" | "SNACK_2" | "DINNER";
        imageUrl?: string;
        items: Array<{
          name: string;
          weightGrams: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          fiber?: number;
          ingredientId?: string;
          recipeId?: string;
          imageUrl?: string;
        }>;
      }) => {
        try {
          const parsed = parseDateString(args.date);
          const entryDate = parsed
            ? new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day))
            : new Date();

          const createdEntries = [];

          for (const item of args.items) {
            let calories = item.calories ?? 0;
            let protein = item.protein ?? 0;
            let carbs = item.carbs ?? 0;
            let fat = item.fat ?? 0;
            let fiber = item.fiber ?? 0;
            let matchedRecipeId = item.recipeId;
            let matchedIngredientId = item.ingredientId;

            // 1. If recipeId provided, calculate nutrition from recipe if calories not provided
            if (matchedRecipeId && calories === 0 && weightGramsValid(item.weightGrams)) {
              const recipe = await prisma.recipe.findUnique({
                where: { id: matchedRecipeId },
                include: {
                  ingredients: {
                    include: {
                      ingredient: true,
                    },
                  },
                },
              });
              if (recipe) {
                const totalNutrition = calculateRecipeNutritionData(recipe);
                const totalRawWeight = (recipe.ingredients || []).reduce(
                  (sum, i) => sum + Number(i.quantityGrams),
                  0
                );
                const cookedWeight = recipe.cookedWeightGrams
                  ? Number(recipe.cookedWeightGrams)
                  : totalRawWeight;
                const per100g = cookedWeight > 0
                  ? calculateCookedNutritionPer100g(totalNutrition, cookedWeight)
                  : totalNutrition;
                const portion = calculatePortionNutrition(per100g, item.weightGrams);
                calories = portion.calories;
                protein = portion.protein;
                carbs = portion.carbs;
                fat = portion.fat;
                fiber = portion.fiber;
              }
            }

            // 2. If neither recipeId nor ingredientId, search recipes first by name using keywords
            if (!matchedRecipeId && !matchedIngredientId && weightGramsValid(item.weightGrams)) {
              const kw = extractSearchKeywords(item.name);
              const candidates = await prisma.recipe.findMany({
                where: {
                  userId,
                  OR: [
                    { name: { contains: item.name} },
                    ...kw.map((k) => ({ name: { contains: k } })),
                  ],
                },
                include: {
                  ingredients: {
                    include: {
                      ingredient: true,
                    },
                  },
                },
                take: 6,
              });

              if (candidates.length > 0) {
                const score = (name: string) => {
                  const lower = name.toLowerCase();
                  let s = 0;
                  if (lower === item.name.toLowerCase()) s += 10;
                  if (lower.includes(item.name.toLowerCase())) s += 5;
                  for (const k of kw) {
                    if (lower.includes(k)) s += 2;
                  }
                  return s;
                };
                candidates.sort((a, b) => score(b.name) - score(a.name));
                const recipe = candidates[0];

                matchedRecipeId = recipe.id;
                if (calories === 0) {
                  const totalNutrition = calculateRecipeNutritionData(recipe);
                  const totalRawWeight = (recipe.ingredients || []).reduce(
                    (sum, i) => sum + Number(i.quantityGrams),
                    0
                  );
                  const cookedWeight = recipe.cookedWeightGrams
                    ? Number(recipe.cookedWeightGrams)
                    : totalRawWeight;
                  const per100g = cookedWeight > 0
                    ? calculateCookedNutritionPer100g(totalNutrition, cookedWeight)
                    : totalNutrition;
                  const portion = calculatePortionNutrition(per100g, item.weightGrams);
                  calories = portion.calories;
                  protein = portion.protein;
                  carbs = portion.carbs;
                  fat = portion.fat;
                  fiber = portion.fiber;
                }
              }
            }

            // 3. If still no recipe and calories === 0, calculate from ingredient using keywords
            if (!matchedRecipeId && calories === 0 && weightGramsValid(item.weightGrams)) {
              let ing = null;
              if (matchedIngredientId) {
                ing = await prisma.ingredient.findUnique({ where: { id: matchedIngredientId } });
              } else {
                const kw = extractSearchKeywords(item.name);
                const candidates = await prisma.ingredient.findMany({
                  where: {
                    OR: [
                      { name: { contains: item.name} },
                      ...kw.map((k) => ({ name: { contains: k } })),
                    ],
                    AND: [{ OR: [{ userId: null }, { userId }] }],
                  },
                  take: 6,
                });

                if (candidates.length > 0) {
                  const score = (name: string) => {
                    const lower = name.toLowerCase();
                    let s = 0;
                    if (lower === item.name.toLowerCase()) s += 10;
                    if (lower.includes(item.name.toLowerCase())) s += 5;
                    for (const k of kw) {
                      if (lower.includes(k)) s += 2;
                    }
                    return s;
                  };
                  candidates.sort((a, b) => score(b.name) - score(a.name));
                  ing = candidates[0];
                }
              }

              if (ing) {
                matchedIngredientId = ing.id;
                const ratio = item.weightGrams / 100;
                calories = Math.round(Number(ing.caloriesPer100g) * ratio * 10) / 10;
                protein = Math.round(Number(ing.proteinPer100g) * ratio * 10) / 10;
                carbs = Math.round(Number(ing.carbsPer100g) * ratio * 10) / 10;
                fat = Math.round(Number(ing.fatPer100g) * ratio * 10) / 10;
                fiber = Math.round(Number(ing.fiberPer100g) * ratio * 10) / 10;
              }
            }

            const entry = await prisma.foodLogEntry.create({
              data: {
                userId,
                date: entryDate,
                mealType: args.mealType as MealType,
                name: item.name,
                weightGrams: item.weightGrams,
                calories,
                protein,
                carbs,
                fat,
                fiber,
                imageUrl: item.imageUrl || args.imageUrl || options?.defaultImageUrl || null,
                ingredientId: matchedIngredientId || null,
                recipeId: matchedRecipeId || null,
              },
            });

            createdEntries.push({
              id: entry.id,
              name: entry.name,
              weightGrams: Number(entry.weightGrams),
              calories: Number(entry.calories),
              protein: Number(entry.protein),
              carbs: Number(entry.carbs),
              fat: Number(entry.fat),
              fiber: Number(entry.fiber),
            });
          }

          const totals = createdEntries.reduce(
            (acc, curr) => ({
              calories: Math.round((acc.calories + curr.calories) * 10) / 10,
              protein: Math.round((acc.protein + curr.protein) * 10) / 10,
              carbs: Math.round((acc.carbs + curr.carbs) * 10) / 10,
              fat: Math.round((acc.fat + curr.fat) * 10) / 10,
              fiber: Math.round((acc.fiber + curr.fiber) * 10) / 10,
            }),
            { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
          );

          // Calculate day totals across all meals for this date
          const allDayEntries = await prisma.foodLogEntry.findMany({
            where: {
              userId,
              date: entryDate,
            },
          });

          const dayTotals = allDayEntries.reduce(
            (acc, curr) => ({
              calories: Math.round((acc.calories + Number(curr.calories)) * 10) / 10,
              protein: Math.round((acc.protein + Number(curr.protein)) * 10) / 10,
              carbs: Math.round((acc.carbs + Number(curr.carbs)) * 10) / 10,
              fat: Math.round((acc.fat + Number(curr.fat)) * 10) / 10,
              fiber: Math.round((acc.fiber + Number(curr.fiber)) * 10) / 10,
            }),
            { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
          );

          return {
            success: true,
            mealType: args.mealType,
            date: args.date,
            entriesCount: createdEntries.length,
            entries: createdEntries,
            totals,
            dayTotals,
          };
        } catch (error) {
          console.error("log_food_entry tool error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ Р·Р°РїРёСЃР°С‚Рё РїСЂРёР№РѕРј С—Р¶С– РІ Р±Р°Р·Сѓ РґР°РЅРёС…" };
        }
      },
    }),

    get_logged_meals: tool({
      description:
        "РћС‚СЂРёРјСѓС” СЃРїРёСЃРѕРє СѓСЃС–С… СЃРїРѕР¶РёС‚РёС… СЃС‚СЂР°РІ С– СЂРѕР·СЂР°С…РѕРІР°РЅС– СЃСѓРјР°СЂРЅС– РљР‘Р–Р’ Р·Р° РѕР±СЂР°РЅСѓ РґР°С‚Сѓ.",
      inputSchema: z.object({
        date: z.string().describe("Р”Р°С‚Р° Сѓ С„РѕСЂРјР°С‚С– YYYY-MM-DD"),
      }),
      execute: async ({ date }: { date: string }) => {
        try {
          const parsed = parseDateString(date);
          const now = new Date();
          const targetDate = parsed
            ? new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day))
            : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

          const entries = await prisma.foodLogEntry.findMany({
            where: {
              userId,
              date: targetDate,
            },
            orderBy: { createdAt: "asc" },
          });

          const totals = entries.reduce(
            (acc, curr) => ({
              calories: Math.round((acc.calories + Number(curr.calories)) * 10) / 10,
              protein: Math.round((acc.protein + Number(curr.protein)) * 10) / 10,
              carbs: Math.round((acc.carbs + Number(curr.carbs)) * 10) / 10,
              fat: Math.round((acc.fat + Number(curr.fat)) * 10) / 10,
              fiber: Math.round((acc.fiber + Number(curr.fiber)) * 10) / 10,
            }),
            { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
          );

          return {
            date,
            count: entries.length,
            entries: entries.map((e) => ({
              id: e.id,
              name: e.name,
              mealType: e.mealType,
              weightGrams: e.weightGrams ? Number(e.weightGrams) : null,
              calories: Number(e.calories),
              protein: Number(e.protein),
              carbs: Number(e.carbs),
              fat: Number(e.fat),
              fiber: Number(e.fiber),
            })),
            totals,
          };
        } catch (error) {
          console.error("get_logged_meals error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕС‚СЂРёРјР°С‚Рё Р·Р°РїРёСЃРё С…Р°СЂС‡СѓРІР°РЅРЅСЏ" };
        }
      },
    }),

    get_nutrition_goals: tool({
      description: "РћС‚СЂРёРјСѓС” РїРѕС‚РѕС‡РЅС– С†С–Р»С– РєР°Р»РѕСЂС–Р№ С‚Р° Р‘Р–Р’ РєРѕСЂРёСЃС‚СѓРІР°С‡Р°.",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          let goal = await prisma.dailyGoal.findUnique({
            where: { userId },
          });
          if (!goal) {
            goal = await prisma.dailyGoal.findFirst({
              where: { userId: null },
            });
          }

          const maintenanceCalories = Number(goal?.maintenanceCalories ?? 2850);
          const targetCalories = Number(goal?.calories ?? 2000);
          const plannedDailyDiff = maintenanceCalories - targetCalories;
          const weeklyKgChange = Math.round((Math.abs(plannedDailyDiff) * 7 / 7700) * 100) / 100;

          const strategyNames: Record<string, string> = {
            WEIGHT_LOSS: "РЎС…СѓРґРЅРµРЅРЅСЏ (РґРµС„С–С†РёС‚)",
            MUSCLE_GAIN: "РќР°Р±С–СЂ Рј'СЏР·РѕРІРѕС— РјР°СЃРё (РїСЂРѕС„С–С†РёС‚)",
            MAINTENANCE: "РџС–РґС‚СЂРёРјРєР° РїРѕС‚РѕС‡РЅРѕС— РІР°РіРё (Р±Р°Р»Р°РЅСЃ)",
          };

          return {
            hasGoal: Boolean(goal),
            goalType: goal?.goalType ?? "WEIGHT_LOSS",
            strategyName: strategyNames[goal?.goalType ?? "WEIGHT_LOSS"] || "РЎС…СѓРґРЅРµРЅРЅСЏ",
            maintenanceCalories,
            targetCalories,
            plannedDailyDifferenceKcal: plannedDailyDiff,
            plannedWeeklyWeightChangeKg: weeklyKgChange,
            targetMacros: {
              protein: Number(goal?.protein ?? 120),
              fat: Number(goal?.fat ?? 65),
              carbs: Number(goal?.carbs ?? 220),
              fiber: Number(goal?.fiber ?? 30),
            },
          };
        } catch (error) {
          console.error("get_nutrition_goals error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕС‚СЂРёРјР°С‚Рё С†С–Р»С– С…Р°СЂС‡СѓРІР°РЅРЅСЏ" };
        }
      },
    }),

    update_nutrition_goals: tool({
      description: "РћРЅРѕРІР»СЋС” С†С–Р»С– С…Р°СЂС‡СѓРІР°РЅРЅСЏ РєРѕСЂРёСЃС‚СѓРІР°С‡Р° (РєР°Р»РѕСЂС–С—, РїС–РґС‚СЂРёРјРєСѓ, Р‘Р–Р’).",
      inputSchema: z.object({
        goalType: z.enum(["WEIGHT_LOSS", "MUSCLE_GAIN", "MAINTENANCE"]).optional().describe("WEIGHT_LOSS | MUSCLE_GAIN | MAINTENANCE"),
        calories: z.coerce.number().optional().describe("Р¦С–Р»СЊРѕРІС– РєР°Р»РѕСЂС–С—"),
        maintenanceCalories: z.coerce.number().optional().describe("РљР°Р»РѕСЂС–С— РїС–РґС‚СЂРёРјРєРё"),
        protein: z.coerce.number().optional().describe("Р‘С–Р»РєРё (Рі)"),
        fat: z.coerce.number().optional().describe("Р–РёСЂРё (Рі)"),
        carbs: z.coerce.number().optional().describe("Р’СѓРіР»РµРІРѕРґРё (Рі)"),
        fiber: z.coerce.number().optional().describe("РљР»С–С‚РєРѕРІРёРЅР° (Рі)"),
      }),
      execute: async (args: {
        goalType?: "WEIGHT_LOSS" | "MUSCLE_GAIN" | "MAINTENANCE";
        calories?: number;
        maintenanceCalories?: number;
        protein?: number;
        fat?: number;
        carbs?: number;
        fiber?: number;
      }) => {
        try {
          const updated = await prisma.dailyGoal.upsert({
            where: { userId },
            update: {
              ...(args.goalType ? { goalType: args.goalType } : {}),
              ...(args.calories ? { calories: Math.round(args.calories) } : {}),
              ...(args.maintenanceCalories ? { maintenanceCalories: Math.round(args.maintenanceCalories) } : {}),
              ...(args.protein !== undefined ? { protein: args.protein } : {}),
              ...(args.fat !== undefined ? { fat: args.fat } : {}),
              ...(args.carbs !== undefined ? { carbs: args.carbs } : {}),
              ...(args.fiber !== undefined ? { fiber: args.fiber } : {}),
            },
            create: {
              userId,
              goalType: args.goalType ?? "WEIGHT_LOSS",
              calories: args.calories ? Math.round(args.calories) : 2000,
              maintenanceCalories: args.maintenanceCalories ? Math.round(args.maintenanceCalories) : 2850,
              protein: args.protein ?? 120,
              fat: args.fat ?? 65,
              carbs: args.carbs ?? 220,
              fiber: args.fiber ?? 30,
            },
          });
          return {
            success: true,
            calories: Number(updated.calories),
            maintenanceCalories: Number(updated.maintenanceCalories),
            goalType: updated.goalType,
          };
        } catch (error) {
          console.error("update_nutrition_goals error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕРЅРѕРІРёС‚Рё С†С–Р»С– С…Р°СЂС‡СѓРІР°РЅРЅСЏ" };
        }
      },
    }),

    get_weight_loss_progress: tool({
      description:
        "РћС‚СЂРёРјСѓС” РїСЂРѕРіСЂРµСЃ СЃС…СѓРґРЅРµРЅРЅСЏ, РІС‚СЂР°С‚Рё Р¶РёСЂСѓ (РєРі) С‚Р° СЃСѓРјР°СЂРЅРѕРіРѕ РґРµС„С–С†РёС‚Сѓ РєР°Р»РѕСЂС–Р№ РєРѕСЂРёСЃС‚СѓРІР°С‡Р° РІС–Рґ РїРѕС‡Р°С‚РєСѓ РІРµРґРµРЅРЅСЏ С‰РѕРґРµРЅРЅРёРєР°.",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const entries = await prisma.foodLogEntry.findMany({
            where: { userId },
            orderBy: { date: "asc" },
          });

          const dayMap = new Map<string, number>();
          for (const e of entries) {
            const dStr = e.date.toISOString().split("T")[0];
            dayMap.set(dStr, (dayMap.get(dStr) || 0) + Number(e.calories));
          }

          const loggedDates = Array.from(dayMap.keys()).sort();
          const totalDaysLogged = loggedDates.length;

          let goal = await prisma.dailyGoal.findUnique({
            where: { userId },
          });
          if (!goal) {
            goal = await prisma.dailyGoal.findFirst({
              where: { userId: null },
            });
          }

          const maintenanceCalories = Number(goal?.maintenanceCalories ?? 2850);
          const targetCalories = Number(goal?.calories ?? 2000);

          let totalEaten = 0;
          let cumulativeMaintenanceDeficit = 0;

          for (const dStr of loggedDates) {
            const eaten = dayMap.get(dStr) || 0;
            totalEaten += eaten;
            cumulativeMaintenanceDeficit += (maintenanceCalories - eaten);
          }

          cumulativeMaintenanceDeficit = Math.round(cumulativeMaintenanceDeficit * 10) / 10;
          const averageDailyCalories = totalDaysLogged > 0
            ? Math.round((totalEaten / totalDaysLogged) * 10) / 10
            : 0;
          const averageDailyDeficit = totalDaysLogged > 0
            ? Math.round((cumulativeMaintenanceDeficit / totalDaysLogged) * 10) / 10
            : 0;

          const estimatedFatLossKg = Math.round((cumulativeMaintenanceDeficit / 7700) * 100) / 100;
          const plannedDailyDeficit = maintenanceCalories - targetCalories;

          return {
            totalDaysLogged,
            firstLoggedDate: loggedDates[0] || null,
            lastLoggedDate: loggedDates[loggedDates.length - 1] || null,
            strategy: goal?.goalType ?? "WEIGHT_LOSS",
            maintenanceCalories,
            targetCalories,
            plannedDailyDeficitKcal: plannedDailyDeficit,
            actualAverageDailyCalories: averageDailyCalories,
            actualAverageDailyDeficitKcal: averageDailyDeficit,
            cumulativeDeficitKcal: cumulativeMaintenanceDeficit,
            estimatedFatLossKg,
            status: cumulativeMaintenanceDeficit > 0 ? "DEFICIT" : (cumulativeMaintenanceDeficit < 0 ? "SURPLUS" : "MAINTENANCE"),
            explanation: `Р—Р° ${totalDaysLogged} Р·Р°С„С–РєСЃРѕРІР°РЅРёС… РґРЅС–РІ РІРё СЃС‚РІРѕСЂРёР»Рё СЃСѓРјР°СЂРЅРёР№ РґРµС„С–С†РёС‚ ${cumulativeMaintenanceDeficit} РєРєР°Р» РІС–РґРЅРѕСЃРЅРѕ РїС–РґС‚СЂРёРјРєРё (${maintenanceCalories} РєРєР°Р»/РґРµРЅСЊ). Р РѕР·СЂР°С…СѓРЅРєРѕРІР° РІС‚СЂР°С‚Р° Р¶РёСЂСѓ: ~${estimatedFatLossKg} РєРі (1 РєРі Р¶РёСЂСѓ в‰€ 7700 РєРєР°Р» РґРµС„С–С†РёС‚Сѓ). Р’Р°С€Рµ СЃРµСЂРµРґРЅС” СЃРїРѕР¶РёРІР°РЅРЅСЏ: ${averageDailyCalories} РєРєР°Р»/РґРµРЅСЊ РїСЂРё РїР»Р°РЅС– ${targetCalories} РєРєР°Р»/РґРµРЅСЊ.`,
          };
        } catch (error) {
          console.error("get_weight_loss_progress error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕС‚СЂРёРјР°С‚Рё РїСЂРѕРіСЂРµСЃ СЃС…СѓРґРЅРµРЅРЅСЏ" };
        }
      },
    }),

    get_nutrition_summary: tool({
      description:
        "РћС‚СЂРёРјСѓС” Р°РЅР°Р»С–С‚РёРєСѓ СЃРїРѕР¶РёРІР°РЅРЅСЏ РєР°Р»РѕСЂС–Р№ С‚Р° Р‘Р–Р’ Р·Р° РїРµСЂС–РѕРґ (РѕСЃС‚Р°РЅРЅС– 7 РґРЅС–РІ, 30 РґРЅС–РІ, РїРѕ С‚РёР¶РЅСЏС… Р°Р±Рѕ РІРµСЃСЊ С‡Р°СЃ). РќРµ РІРёРєРѕСЂРёСЃС‚РѕРІСѓРІР°С‚Рё РґР»СЏ Р·Р°Р»РёС€РєС–РІ С—Р¶С–.",
      inputSchema: z.object({
        period: z
          .enum(["last_7_days", "last_30_days", "by_weeks", "all_time"])
          .optional()
          .default("last_7_days")
          .describe("last_7_days | last_30_days | by_weeks | all_time"),
        startDate: z.string().nullable().optional().describe("YYYY-MM-DD"),
        endDate: z.string().nullable().optional().describe("YYYY-MM-DD"),
      }),
      execute: async ({ period, startDate, endDate }: { period?: "last_7_days" | "last_30_days" | "by_weeks" | "all_time"; startDate?: string | null; endDate?: string | null }) => {
        try {
          const now = new Date();
          let fromDate: Date;
          let toDate: Date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59));

          const parsedStart = parseDateString(startDate);
          if (parsedStart) {
            fromDate = new Date(Date.UTC(parsedStart.year, parsedStart.month - 1, parsedStart.day, 0, 0, 0));
          } else if (period === "last_7_days") {
            fromDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0));
          } else if (period === "last_30_days") {
            fromDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0));
          } else {
            fromDate = new Date(Date.UTC(2020, 0, 1, 0, 0, 0));
          }

          const parsedEnd = parseDateString(endDate);
          if (parsedEnd) {
            toDate = new Date(Date.UTC(parsedEnd.year, parsedEnd.month - 1, parsedEnd.day, 23, 59, 59));
          }

          const entries = await prisma.foodLogEntry.findMany({
            where: {
              userId,
              date: {
                gte: fromDate,
                lte: toDate,
              },
            },
            orderBy: { date: "asc" },
          });

          // Group by date
          const dayMap = new Map<string, { date: string; calories: number; protein: number; fat: number; carbs: number; fiber: number; count: number }>();

          for (const e of entries) {
            const dStr = e.date.toISOString().split("T")[0];
            const existing = dayMap.get(dStr) || { date: dStr, calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, count: 0 };
            existing.calories += Number(e.calories);
            existing.protein += Number(e.protein);
            existing.fat += Number(e.fat);
            existing.carbs += Number(e.carbs);
            existing.fiber += Number(e.fiber);
            existing.count += 1;
            dayMap.set(dStr, existing);
          }

          const days = Array.from(dayMap.values()).map((d) => ({
            date: d.date,
            calories: Math.round(d.calories * 10) / 10,
            protein: Math.round(d.protein * 10) / 10,
            fat: Math.round(d.fat * 10) / 10,
            carbs: Math.round(d.carbs * 10) / 10,
            fiber: Math.round(d.fiber * 10) / 10,
            entriesCount: d.count,
          }));

          const totalDaysLogged = days.length;
          const totals = days.reduce(
            (acc, curr) => ({
              calories: Math.round((acc.calories + curr.calories) * 10) / 10,
              protein: Math.round((acc.protein + curr.protein) * 10) / 10,
              fat: Math.round((acc.fat + curr.fat) * 10) / 10,
              carbs: Math.round((acc.carbs + curr.carbs) * 10) / 10,
              fiber: Math.round((acc.fiber + curr.fiber) * 10) / 10,
            }),
            { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
          );

          const dailyAverages = totalDaysLogged > 0 ? {
            calories: Math.round((totals.calories / totalDaysLogged) * 10) / 10,
            protein: Math.round((totals.protein / totalDaysLogged) * 10) / 10,
            fat: Math.round((totals.fat / totalDaysLogged) * 10) / 10,
            carbs: Math.round((totals.carbs / totalDaysLogged) * 10) / 10,
            fiber: Math.round((totals.fiber / totalDaysLogged) * 10) / 10,
          } : null;

          // Fetch user's caloric goals for deficit and fat loss estimation
          let goal = await prisma.dailyGoal.findUnique({
            where: { userId },
          });
          if (!goal) {
            goal = await prisma.dailyGoal.findFirst({
              where: { userId: null },
            });
          }

          const maintenanceCalories = Number(goal?.maintenanceCalories ?? 2850);
          const targetCalories = Number(goal?.calories ?? 2000);

          let cumulativeMaintenanceDeficit = 0;
          for (const d of days) {
            cumulativeMaintenanceDeficit += (maintenanceCalories - d.calories);
          }
          cumulativeMaintenanceDeficit = Math.round(cumulativeMaintenanceDeficit * 10) / 10;

          const averageDailyDeficit = totalDaysLogged > 0
            ? Math.round((cumulativeMaintenanceDeficit / totalDaysLogged) * 10) / 10
            : 0;

          // 1 kg of body fat в‰€ 7,700 kcal deficit
          const estimatedFatLossKg = Math.round((cumulativeMaintenanceDeficit / 7700) * 100) / 100;

          const plannedDailyDeficit = maintenanceCalories - targetCalories;
          const deficitAndWeightProgress = {
            hasGoal: Boolean(goal),
            strategy: goal?.goalType ?? "WEIGHT_LOSS",
            maintenanceCalories,
            targetCalories,
            plannedDailyDeficitKcal: plannedDailyDeficit,
            totalDaysLogged,
            cumulativeDeficitKcal: cumulativeMaintenanceDeficit,
            averageDailyDeficitKcal: averageDailyDeficit,
            estimatedFatLossKg,
            targetMacros: {
              protein: Number(goal?.protein ?? 120),
              fat: Number(goal?.fat ?? 65),
              carbs: Number(goal?.carbs ?? 220),
              fiber: Number(goal?.fiber ?? 30),
            },
            status: cumulativeMaintenanceDeficit > 0 ? "DEFICIT" : (cumulativeMaintenanceDeficit < 0 ? "SURPLUS" : "MAINTENANCE"),
            explanation: `Р—Р° ${totalDaysLogged} Р·Р°С„С–РєСЃРѕРІР°РЅРёС… РґРЅС–РІ СЃСѓРјР°СЂРЅРёР№ РґРµС„С–С†РёС‚ РІС–Рґ РїС–РґС‚СЂРёРјРєРё (${maintenanceCalories} РєРєР°Р»/РґРµРЅСЊ) СЃРєР»Р°РґР°С” ${cumulativeMaintenanceDeficit} РєРєР°Р». Р РѕР·СЂР°С…СѓРЅРєРѕРІР° РІС‚СЂР°С‚Р° Р¶РёСЂСѓ: ~${estimatedFatLossKg} РєРі (1 РєРі Р¶РёСЂСѓ в‰€ 7700 РєРєР°Р» РґРµС„С–С†РёС‚Сѓ).`,
          };

          // Group by calendar weeks ONLY if period === "by_weeks"
          let weeklyBreakdown = null;
          if (period === "by_weeks") {
            const weekMap = new Map<string, { weekLabel: string; calories: number; protein: number; fat: number; carbs: number; daysCount: number }>();
            for (const d of days) {
              const dt = new Date(d.date);
              const dayOfWeek = dt.getUTCDay() === 0 ? 7 : dt.getUTCDay();
              const monday = new Date(dt);
              monday.setUTCDate(dt.getUTCDate() - dayOfWeek + 1);
              const sunday = new Date(monday);
              sunday.setUTCDate(monday.getUTCDate() + 6);
              const label = `${monday.toISOString().split("T")[0]} вЂ” ${sunday.toISOString().split("T")[0]}`;

              const w = weekMap.get(label) || { weekLabel: label, calories: 0, protein: 0, fat: 0, carbs: 0, daysCount: 0 };
              w.calories += d.calories;
              w.protein += d.protein;
              w.fat += d.fat;
              w.carbs += d.carbs;
              w.daysCount += 1;
              weekMap.set(label, w);
            }

            weeklyBreakdown = Array.from(weekMap.values()).map((w) => ({
              week: w.weekLabel,
              daysLogged: w.daysCount,
              totalCalories: Math.round(w.calories * 10) / 10,
              averageCaloriesPerDay: Math.round((w.calories / w.daysCount) * 10) / 10,
              averageProteinPerDay: Math.round((w.protein / w.daysCount) * 10) / 10,
              averageFatPerDay: Math.round((w.fat / w.daysCount) * 10) / 10,
              averageCarbsPerDay: Math.round((w.carbs / w.daysCount) * 10) / 10,
            }));
          }

          return {
            period: period || "last_7_days",
            totalDaysLogged,
            totals,
            dailyAverages,
            deficitAndWeightProgress,
            weeklyBreakdown,
          };
        } catch (error) {
          console.error("get_nutrition_summary error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РѕС‚СЂРёРјР°С‚Рё Р·РІРµРґРµРЅС– РґР°РЅС– Р°РЅР°Р»С–С‚РёРєРё" };
        }
      },
    }),

    delete_logged_meal: tool({
      description: "Р’РёРґР°Р»СЏС” РєРѕРЅРєСЂРµС‚РЅРёР№ Р·Р°РїРёСЃ СЃРїРѕР¶РёРІР°РЅРЅСЏ С—Р¶С– Р·С– С‰РѕРґРµРЅРЅРёРєР° Р·Р° Р№РѕРіРѕ ID.",
      inputSchema: z.object({
        entryId: z.string().describe("ID Р·Р°РїРёСЃСѓ РІ С‚Р°Р±Р»РёС†С– food_log_entries"),
      }),
      execute: async ({ entryId }: { entryId: string }) => {
        try {
          const existing = await prisma.foodLogEntry.findFirst({
            where: { id: entryId, userId },
          });

          if (!existing) {
            return { error: "Р—Р°РїРёСЃ РЅРµ Р·РЅР°Р№РґРµРЅРѕ Р°Р±Рѕ Сѓ РІР°СЃ РЅРµРјР°С” РїСЂР°РІ РЅР° Р№РѕРіРѕ РІРёРґР°Р»РµРЅРЅСЏ" };
          }

          await prisma.foodLogEntry.delete({
            where: { id: entryId },
          });

          return { success: true, deletedName: existing.name };
        } catch (error) {
          console.error("delete_logged_meal error:", error);
          return { error: "РќРµ РІРґР°Р»РѕСЃСЏ РІРёРґР°Р»РёС‚Рё Р·Р°РїРёСЃ" };
        }
      },
    }),
  };
}

function weightGramsValid(w: unknown): w is number {
  return typeof w === "number" && !isNaN(w) && w > 0;
}

function parseDateString(dateStr: string | null | undefined): { year: number; month: number; day: number } | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const dateOnly = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr.trim();
  const parts = dateOnly.split("-").map(Number);
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
    return null;
  }
  return { year: parts[0], month: parts[1], day: parts[2] };
}

function extractSearchKeywords(query: string): string[] {
  const stopwords = new Set([
    "Р·", "Р·С–", "С–Р·", "С‚Р°", "С–", "Р№", "РІ", "Сѓ", "РЅР°", "РґРѕ", "РїРѕ", "РїС–Рґ", "РґР»СЏ", "РїСЂРѕ", "Р±РµР·", "РІС–Рґ", "С‡РµСЂРµР·", "РіСЂР°Рј", "РіСЂР°РјС–РІ", "Рі", "РїРѕСЂС†С–СЏ", "РїРѕСЂС†С–С—", "Р·'С—РІ", "Р·С—Р»Р°", "Р·'С—Р»Р°", "Р·С—РІ"
  ]);
  const clean = query.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, " ").toLowerCase();
  const words = clean.split(/\s+/).filter((w) => w.length >= 2 && !stopwords.has(w));

  const keywords: string[] = [];
  const endings = [
    "Р°РјРё", "СЏРјРё", "РёРјРё", "РѕРіРѕ", "РѕРјСѓ", "РѕС—", "С–Р№",
    "РёС…", "Р°С…", "СЏС…", "РµРј", "РѕРј", "Р°Рј", "СЏРј",
    "С–РІ", "РµРІ", "С”СЋ", "РѕСЋ", "РёР№", "С–Р№",
    "РєР°", "РєРё", "РєСѓ", "РєРѕРј", "С†С–",
    "Р°", "Рµ", "Рё", "С–", "Рѕ", "Сѓ", "СЏ", "С”", "СЋ"
  ];

  for (const word of words) {
    keywords.push(word);
    let stemmed = word;
    for (const ending of endings) {
      if (word.length - ending.length >= 3 && word.endsWith(ending)) {
        stemmed = word.slice(0, -ending.length);
        break;
      }
    }
    if (stemmed !== word && stemmed.length >= 3) {
      keywords.push(stemmed);
    }
  }

  return Array.from(new Set(keywords));
}
