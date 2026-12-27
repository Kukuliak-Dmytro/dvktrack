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
      description: "Пошук одного або кількох продуктів та страв у базі за назвою. Передавай queries для пошуку кількох продуктів за один виклик.",
      inputSchema: z.object({
        query: z.string().optional().describe("Назва одного продукту для пошуку"),
        queries: z.array(z.string()).optional().describe("Список назв кількох продуктів для одночасного пошуку"),
      }),
      execute: async ({ query, queries }: { query?: string; queries?: string[] }) => {
        try {
          const searchList = Array.from(
            new Set(
              [...(queries ?? []), ...(query ? [query] : [])]
                .map((q) => q.trim())
                .filter((q) => q.length > 0)
            )
          );
          if (searchList.length === 0) {
            return { ingredients: [], recipes: [] };
          }

          const [allIngredients, allRecipes] = await Promise.all([
            prisma.ingredient.findMany({
              where: {
                OR: [{ userId: null }, { userId }],
              },
              select: {
                id: true,
                name: true,
                caloriesPer100g: true,
                proteinPer100g: true,
                carbsPer100g: true,
                fatPer100g: true,
                fiberPer100g: true,
              },
            }),
            prisma.recipe.findMany({
              where: { userId },
              select: {
                id: true,
                name: true,
              },
            }),
          ]);

          const matchedIngredientsMap = new Map<string, (typeof allIngredients)[number]>();
          const matchedRecipeIdsSet = new Set<string>();

          for (const q of searchList) {
            const kw = extractSearchKeywords(q);
            const topIngs = allIngredients
              .map((ing) => ({ ing, s: scoreNameMatch(ing.name, q, kw) }))
              .filter((x) => x.s > 0)
              .sort((a, b) => b.s - a.s)
              .slice(0, searchList.length > 1 ? 3 : 5);
            for (const { ing } of topIngs) {
              matchedIngredientsMap.set(ing.id, ing);
            }

            const topRecs = allRecipes
              .map((r) => ({ id: r.id, s: scoreNameMatch(r.name, q, kw) }))
              .filter((x) => x.s > 0)
              .sort((a, b) => b.s - a.s)
              .slice(0, searchList.length > 1 ? 2 : 5);
            for (const { id } of topRecs) {
              matchedRecipeIdsSet.add(id);
            }
          }

          const ingredients = Array.from(matchedIngredientsMap.values());
          const matchedRecipeIds = Array.from(matchedRecipeIdsSet);

          const recipes = matchedRecipeIds.length > 0
            ? await prisma.recipe.findMany({
                where: { id: { in: matchedRecipeIds } },
                include: {
                  ingredients: {
                    include: {
                      ingredient: true,
                    },
                  },
                },
              })
            : [];
          recipes.sort((a, b) => matchedRecipeIds.indexOf(a.id) - matchedRecipeIds.indexOf(b.id));

          return {
            ingredients: ingredients.map((ing) => ({
              id: ing.id,
              name: ing.name,
              caloriesPer100g: Number(ing.caloriesPer100g),
              proteinPer100g: Number(ing.proteinPer100g),
              carbsPer100g: Number(ing.carbsPer100g),
              fatPer100g: Number(ing.fatPer100g),
              fiberPer100g: Number(ing.fiberPer100g),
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
          return { error: "Не вдалося виконати пошук у базі даних" };
        }
      },
    }),

    get_available_dishes: tool({
      description:
        "Отримує список приготованих страв і залишків їжі в холодильнику (що лишилося, що є з їжі, що не доїв).",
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
          return { error: "Не вдалося отримати список доступних страв" };
        }
      },
    }),

    create_ingredient: tool({
      description:
        "Створює новий базовий інгредієнт у бібліотеці користувача з вказанням КБЖВ на 100 грамів. ВИКЛИКАТИ ТІЛЬКИ коли користувач ПРЯМО попросив створити або додати новий продукт до бази. Заборонено викликати без прямого прохання користувача.",
      inputSchema: z.object({
        name: z.string().describe("Назва продукту"),
        caloriesPer100g: z.number().min(0).describe("Калорійність на 100г"),
        proteinPer100g: z.number().min(0).describe("Білки на 100г"),
        carbsPer100g: z.number().min(0).describe("Вуглеводи на 100г"),
        fatPer100g: z.number().min(0).describe("Жири на 100г"),
        fiberPer100g: z.number().min(0).describe("Клітковина на 100г"),
      }),
      execute: async (args: {
        name: string;
        caloriesPer100g: number;
        proteinPer100g: number;
        carbsPer100g: number;
        fatPer100g: number;
        fiberPer100g: number;
      }) => {
        try {
          const existing = await prisma.ingredient.findFirst({
            where: {
              name: { equals: args.name },
              OR: [{ userId: null }, { userId }],
            },
          });

          if (existing) {
            return {
              id: existing.id,
              name: existing.name,
              created: false,
              message: "Продукт уже існує в базі даних",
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
              fiberPer100g: args.fiberPer100g,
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
          return { error: "Не вдалося створити інгредієнт" };
        }
      },
    }),
    create_dish: tool({
      description:
        "Створює нову страву (рецепт) зі списку інгредієнтів та фінальної ваги готової страви (cookedWeightGrams). Використовуй цей інструмент, коли користувач просить створити/зберегти страву, дає список інгредієнтів або вказує вагу готової страви.",
      inputSchema: z.object({
        name: z.string().trim().min(2).max(250).describe("Логічна коротка назва страви (до 250 символів)"),
        cookedWeightGrams: z
          .number()
          .describe("Фінальна вага готової страви в грамах після приготування"),
        description: z
          .string()
          .trim()
          .max(100)
          .optional()
          .describe("Короткий опис страви (до 100 символів)"),
        instructions: z
          .string()
          .optional()
          .describe("Покрокова інструкція приготування страви простим текстом (нумеровані кроки з нового рядка)"),
        servings: z.number().optional().default(1).describe("Кількість порцій"),
        ingredients: z
          .array(
            z.object({
              name: z.string().describe("Назва інгредієнта"),
              quantityGrams: z.number().describe("Вага сирого інгредієнта в грамах"),
              ingredientId: z.string().optional().describe("ID інгредієнта у базі якщо відомий"),
              caloriesPer100g: z.number().min(0).optional().describe("Калорійність на 100г сирого інгредієнта (обов'язково, якщо немає ingredientId)"),
              proteinPer100g: z.number().min(0).optional().describe("Білки на 100г сирого інгредієнта (обов'язково, якщо немає ingredientId)"),
              fatPer100g: z.number().min(0).optional().describe("Жири на 100г сирого інгредієнта (обов'язково, якщо немає ingredientId)"),
              carbsPer100g: z.number().min(0).optional().describe("Вуглеводи на 100г сирого інгредієнта (обов'язково, якщо немає ingredientId)"),
              fiberPer100g: z.number().min(0).optional().describe("Клітковина на 100г сирого інгредієнта (обов'язково, якщо немає ingredientId)"),
            })
          )
          .min(1)
          .describe("Список інгредієнтів страви з їхньою сирою вагою в грамах та КБЖВК на 100г"),
      }),
      execute: async (args: {
        name: string;
        cookedWeightGrams: number;
        description?: string;
        instructions?: string;
        servings?: number;
        ingredients: Array<{
          name: string;
          quantityGrams: number;
          ingredientId?: string;
          caloriesPer100g?: number;
          proteinPer100g?: number;
          fatPer100g?: number;
          carbsPer100g?: number;
          fiberPer100g?: number;
        }>;
      }) => {
        try {
          const resolvedIngredients: Array<{
            ingredientId: string;
            quantityGrams: number;
            name: string;
          }> = [];

          const normalizeName = (s: string) =>
            s.toLowerCase().replace(/,/g, ".").replace(/\s+/g, " ").trim();

          const existingIngredients = await prisma.ingredient.findMany({
            where: { OR: [{ userId: null }, { userId }] },
            select: { id: true, name: true },
          });

          for (const item of args.ingredients) {
            let matchedId = item.ingredientId;
            if (!matchedId) {
              const targetNorm = normalizeName(item.name);
              const matched =
                existingIngredients.find((i) => normalizeName(i.name) === targetNorm) ??
                existingIngredients.find((i) => normalizeName(i.name).includes(targetNorm));
              if (matched) {
                matchedId = matched.id;
              } else if (
                item.caloriesPer100g !== undefined &&
                item.proteinPer100g !== undefined &&
                item.carbsPer100g !== undefined &&
                item.fatPer100g !== undefined &&
                item.fiberPer100g !== undefined
              ) {
                const newIng = await prisma.ingredient.create({
                  data: {
                    userId,
                    name: item.name,
                    caloriesPer100g: item.caloriesPer100g,
                    proteinPer100g: item.proteinPer100g,
                    carbsPer100g: item.carbsPer100g,
                    fatPer100g: item.fatPer100g,
                    fiberPer100g: item.fiberPer100g,
                    isCustom: true,
                  },
                });
                matchedId = newIng.id;
                existingIngredients.push({ id: newIng.id, name: newIng.name });
              } else {
                return {
                  error: `Інгредієнт "${item.name}" не знайдено в базі. Повтори виклик create_dish і передай для нього всі 5 макросів: caloriesPer100g, proteinPer100g, fatPer100g, carbsPer100g, fiberPer100g.`,
                };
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
              instructions: args.instructions || null,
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
          return { error: "Не вдалося створити страву" };
        }
      },
    }),

    log_food_entry: tool({
      description: "Записує спожиту їжу користувача за обраний прийом та дату.",
      inputSchema: z.object({
        date: z.string().describe("YYYY-MM-DD"),
        mealType: z
          .enum(["BREAKFAST", "SNACK_1", "LUNCH", "SNACK_2", "DINNER"])
          .describe("BREAKFAST | SNACK_1 | LUNCH | SNACK_2 | DINNER"),
        imageUrl: z.string().optional().describe("URL фотографії страви в сховищі"),
        items: z.array(
          z.object({
            name: z.string().describe("Назва"),
            weightGrams: z.number().min(0).describe("Вага в грамах"),
            calories: z.number().min(0).describe("Калорії"),
            protein: z.number().min(0).describe("Білки"),
            carbs: z.number().min(0).describe("Вуглеводи"),
            fat: z.number().min(0).describe("Жири"),
            fiber: z.number().min(0).describe("Клітковина"),
            ingredientId: z.string().optional(),
            recipeId: z.string().optional(),
            imageUrl: z.string().optional().describe("URL фотографії для окремого продукту"),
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
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          fiber: number;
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
            let calories = item.calories;
            let protein = item.protein;
            let carbs = item.carbs;
            let fat = item.fat;
            let fiber = item.fiber;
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
              const allRecipes = await prisma.recipe.findMany({
                where: { userId },
                select: { id: true, name: true },
              });
              const bestRecipe = allRecipes
                .map((r) => ({ id: r.id, s: scoreNameMatch(r.name, item.name, kw) }))
                .filter((x) => x.s > 0)
                .sort((a, b) => b.s - a.s)[0];

              if (bestRecipe) {
                matchedRecipeId = bestRecipe.id;
                if (calories === 0) {
                  const recipe = await prisma.recipe.findUnique({
                    where: { id: bestRecipe.id },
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
              }
            }

            // 3. If still no recipe and calories === 0, calculate from ingredient using keywords
            if (!matchedRecipeId && calories === 0 && weightGramsValid(item.weightGrams)) {
              let ing = null;
              if (matchedIngredientId) {
                ing = await prisma.ingredient.findUnique({ where: { id: matchedIngredientId } });
              } else {
                const kw = extractSearchKeywords(item.name);
                const allIngredients = await prisma.ingredient.findMany({
                  where: { OR: [{ userId: null }, { userId }] },
                });
                const bestIng = allIngredients
                  .map((i) => ({ i, s: scoreNameMatch(i.name, item.name, kw) }))
                  .filter((x) => x.s > 0)
                  .sort((a, b) => b.s - a.s)[0];
                if (bestIng) {
                  ing = bestIng.i;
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
              date: utcDayRange(entryDate),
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
          return { error: "Не вдалося записати прийом їжі в базу даних" };
        }
      },
    }),

    get_logged_meals: tool({
      description:
        "Отримує список усіх спожитих страв і розраховані сумарні КБЖВ за обрану дату.",
      inputSchema: z.object({
        date: z.string().describe("Дата у форматі YYYY-MM-DD"),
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
              date: utcDayRange(targetDate),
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
          return { error: "Не вдалося отримати записи харчування" };
        }
      },
    }),

    get_nutrition_goals: tool({
      description: "Отримує поточні цілі калорій та БЖВ користувача.",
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
            WEIGHT_LOSS: "Схуднення (дефіцит)",
            MUSCLE_GAIN: "Набір м'язової маси (профіцит)",
            MAINTENANCE: "Підтримка поточної ваги (баланс)",
          };

          return {
            hasGoal: Boolean(goal),
            goalType: goal?.goalType ?? "WEIGHT_LOSS",
            strategyName: strategyNames[goal?.goalType ?? "WEIGHT_LOSS"] || "Схуднення",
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
          return { error: "Не вдалося отримати цілі харчування" };
        }
      },
    }),

    update_nutrition_goals: tool({
      description: "Оновлює цілі харчування користувача (калорії, підтримку, БЖВ).",
      inputSchema: z.object({
        goalType: z.enum(["WEIGHT_LOSS", "MUSCLE_GAIN", "MAINTENANCE"]).optional().describe("WEIGHT_LOSS | MUSCLE_GAIN | MAINTENANCE"),
        calories: z.coerce.number().optional().describe("Цільові калорії"),
        maintenanceCalories: z.coerce.number().optional().describe("Калорії підтримки"),
        protein: z.coerce.number().optional().describe("Білки (г)"),
        fat: z.coerce.number().optional().describe("Жири (г)"),
        carbs: z.coerce.number().optional().describe("Вуглеводи (г)"),
        fiber: z.coerce.number().optional().describe("Клітковина (г)"),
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
          return { error: "Не вдалося оновити цілі харчування" };
        }
      },
    }),

    get_weight_loss_progress: tool({
      description:
        "Отримує прогрес схуднення, втрати жиру (кг) та сумарного дефіциту калорій користувача від початку ведення щоденника.",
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
            explanation: `За ${totalDaysLogged} зафіксованих днів ви створили сумарний дефіцит ${cumulativeMaintenanceDeficit} ккал відносно підтримки (${maintenanceCalories} ккал/день). Розрахункова втрата жиру: ~${estimatedFatLossKg} кг (1 кг жиру ≈ 7700 ккал дефіциту). Ваше середнє споживання: ${averageDailyCalories} ккал/день при плані ${targetCalories} ккал/день.`,
          };
        } catch (error) {
          console.error("get_weight_loss_progress error:", error);
          return { error: "Не вдалося отримати прогрес схуднення" };
        }
      },
    }),

    get_nutrition_summary: tool({
      description:
        "Отримує аналітику споживання калорій та БЖВ за період (останні 7 днів, 30 днів, по тижнях або весь час). Не використовувати для залишків їжі.",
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

          // 1 kg of body fat ≈ 7,700 kcal deficit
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
            explanation: `За ${totalDaysLogged} зафіксованих днів сумарний дефіцит від підтримки (${maintenanceCalories} ккал/день) складає ${cumulativeMaintenanceDeficit} ккал. Розрахункова втрата жиру: ~${estimatedFatLossKg} кг (1 кг жиру ≈ 7700 ккал дефіциту).`,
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
              const label = `${monday.toISOString().split("T")[0]} — ${sunday.toISOString().split("T")[0]}`;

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
          return { error: "Не вдалося отримати зведені дані аналітики" };
        }
      },
    }),

    delete_logged_meal: tool({
      description: "Видаляє конкретний запис споживання їжі зі щоденника за його ID.",
      inputSchema: z.object({
        entryId: z.string().describe("ID запису в таблиці food_log_entries"),
      }),
      execute: async ({ entryId }: { entryId: string }) => {
        try {
          const existing = await prisma.foodLogEntry.findFirst({
            where: { id: entryId, userId },
          });

          if (!existing) {
            return { error: "Запис не знайдено або у вас немає прав на його видалення" };
          }

          await prisma.foodLogEntry.delete({
            where: { id: entryId },
          });

          return { success: true, deletedName: existing.name };
        } catch (error) {
          console.error("delete_logged_meal error:", error);
          return { error: "Не вдалося видалити запис" };
        }
      },
    }),
  };
}

function utcDayRange(dayStartUtc: Date): { gte: Date; lt: Date } {
  return {
    gte: dayStartUtc,
    lt: new Date(dayStartUtc.getTime() + 86_400_000),
  };
}

function scoreNameMatch(name: string, query: string, keywords: string[]): number {
  const lower = name.toLowerCase();
  const queryLower = query.toLowerCase();
  let s = 0;
  if (lower === queryLower) s += 10;
  if (queryLower.length > 0 && lower.includes(queryLower)) s += 5;
  for (const k of keywords) {
    if (lower.includes(k)) s += 2;
  }
  return s;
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
    "з", "зі", "із", "та", "і", "й", "в", "у", "на", "до", "по", "під", "для", "про", "без", "від", "через", "грам", "грамів", "г", "порція", "порції", "з'їв", "зїла", "з'їла", "зїв"
  ]);
  const clean = query.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, " ").toLowerCase();
  const words = clean.split(/\s+/).filter((w) => w.length >= 2 && !stopwords.has(w));

  const keywords: string[] = [];
  const endings = [
    "ами", "ями", "ими", "ого", "ому", "ої", "ій",
    "их", "ах", "ях", "ем", "ом", "ам", "ям",
    "ів", "ев", "єю", "ою", "ий", "ій",
    "ка", "ки", "ку", "ком", "ці",
    "а", "е", "и", "і", "о", "у", "я", "є", "ю"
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
