import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import type { PrismaClient } from "../../generated/prisma";
import { getAgentTools } from "./tools";

function createMockPrisma() {
  return {
    ingredient: {
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockImplementation(async ({ data }) => ({
        id: "ing-1",
        ...data,
      })),
    },
    recipe: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockImplementation(async ({ data }) => ({
        id: "rec-1",
        name: data.name,
        servings: data.servings,
        cookedWeightGrams: data.cookedWeightGrams,
        ingredients: [
          {
            quantityGrams: 100,
            ingredient: {
              caloriesPer100g: 150,
              proteinPer100g: 10,
              carbsPer100g: 20,
              fatPer100g: 5,
              fiberPer100g: 3,
            },
          },
        ],
      })),
    },
  };
}

describe("AI agent tools macro requirements", () => {
  it("log_food_entry requires all 5 non-negative macros", () => {
    const tools = getAgentTools(createMockPrisma() as unknown as PrismaClient, "user-1");
    const schema = tools.log_food_entry.inputSchema as z.ZodType;

    const valid = schema.safeParse({
      date: "2026-04-12",
      mealType: "LUNCH",
      items: [
        {
          name: "Курка",
          weightGrams: 150,
          calories: 247.5,
          protein: 46.5,
          carbs: 0,
          fat: 5.4,
          fiber: 0,
        },
      ],
    });
    expect(valid.success).toBe(true);

    for (const missingField of ["calories", "protein", "carbs", "fat", "fiber"] as const) {
      const item: Record<string, unknown> = {
        name: "Курка",
        weightGrams: 150,
        calories: 247.5,
        protein: 46.5,
        carbs: 0,
        fat: 5.4,
        fiber: 0,
      };
      delete item[missingField];
      const res = schema.safeParse({
        date: "2026-04-12",
        mealType: "LUNCH",
        items: [item],
      });
      expect(res.success).toBe(false);
    }

    const negative = schema.safeParse({
      date: "2026-04-12",
      mealType: "LUNCH",
      items: [
        {
          name: "Курка",
          weightGrams: 150,
          calories: -1,
          protein: 46.5,
          carbs: 0,
          fat: 5.4,
          fiber: 0,
        },
      ],
    });
    expect(negative.success).toBe(false);
  });

  it("create_ingredient requires all 5 non-negative per-100g macros including fiberPer100g", () => {
    const tools = getAgentTools(createMockPrisma() as unknown as PrismaClient, "user-1");
    const schema = tools.create_ingredient.inputSchema as z.ZodType;

    const valid = schema.safeParse({
      name: "Гречка",
      caloriesPer100g: 343,
      proteinPer100g: 13.3,
      carbsPer100g: 71.5,
      fatPer100g: 3.4,
      fiberPer100g: 10,
    });
    expect(valid.success).toBe(true);

    const missingFiber = schema.safeParse({
      name: "Гречка",
      caloriesPer100g: 343,
      proteinPer100g: 13.3,
      carbsPer100g: 71.5,
      fatPer100g: 3.4,
    });
    expect(missingFiber.success).toBe(false);

    const negativeFiber = schema.safeParse({
      name: "Гречка",
      caloriesPer100g: 343,
      proteinPer100g: 13.3,
      carbsPer100g: 71.5,
      fatPer100g: 3.4,
      fiberPer100g: -1,
    });
    expect(negativeFiber.success).toBe(false);
  });

  it("create_dish requires all 5 per-100g macros before auto-creating an unmatched ingredient", async () => {
    const prisma = createMockPrisma();
    const tools = getAgentTools(prisma as unknown as PrismaClient, "user-1");
    const execute = tools.create_dish.execute;
    expect(execute).toBeDefined();
    if (!execute) return;

    const partialResult = await execute(
      {
        name: "Тестова страва",
        cookedWeightGrams: 200,
        ingredients: [
          {
            name: "Новий інгредієнт",
            quantityGrams: 100,
            caloriesPer100g: 150,
            proteinPer100g: 10,
            carbsPer100g: 20,
            fatPer100g: 5,
          },
        ],
      },
      { toolCallId: "tc-1", messages: [] } as unknown as Parameters<typeof execute>[1],
    );

    expect(partialResult).toMatchObject({
      error: expect.stringContaining("fiberPer100g"),
    });
    expect(prisma.ingredient.create).not.toHaveBeenCalled();

    const fullResult = await execute(
      {
        name: "Тестова страва",
        cookedWeightGrams: 200,
        ingredients: [
          {
            name: "Новий інгредієнт",
            quantityGrams: 100,
            caloriesPer100g: 150,
            proteinPer100g: 10,
            carbsPer100g: 20,
            fatPer100g: 5,
            fiberPer100g: 0,
          },
        ],
      },
      { toolCallId: "tc-2", messages: [] } as unknown as Parameters<typeof execute>[1],
    );

    expect(prisma.ingredient.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Новий інгредієнт",
        caloriesPer100g: 150,
        proteinPer100g: 10,
        carbsPer100g: 20,
        fatPer100g: 5,
        fiberPer100g: 0,
        isCustom: true,
      },
    });
    expect(fullResult).toMatchObject({
      id: "rec-1",
      name: "Тестова страва",
    });
  });
});
