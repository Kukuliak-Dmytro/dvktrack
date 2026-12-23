import { describe, expect, it } from "vitest";
import {
  calculateCookedNutritionPer100g,
  calculateIngredientNutrition,
  calculateNutritionPerServing,
  calculatePortionNutrition,
  calculateRecipeNutrition,
  calculateRecipeNutritionData,
} from "./nutrition";

describe("nutrition calculations", () => {
  const oatsPer100g = {
    calories: 389,
    protein: 16.9,
    carbs: 66.3,
    fat: 6.9,
    fiber: 10.6,
  };

  it("scales ingredient macros from per-100g values with 1-decimal rounding", () => {
    expect(calculateIngredientNutrition(oatsPer100g, 50)).toEqual({
      calories: 194.5,
      protein: 8.5,
      carbs: 33.2,
      fat: 3.5,
      fiber: 5.3,
    });
  });

  it("sums recipe ingredient totals accurately", () => {
    const chickenPer100g = {
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
      fiber: 0,
    };

    const total = calculateRecipeNutrition([
      { ingredientId: "oats", quantityGrams: 100, nutritionalData: oatsPer100g },
      { ingredientId: "chicken", quantityGrams: 200, nutritionalData: chickenPer100g },
    ]);

    expect(total).toEqual({
      calories: 719,
      protein: 78.9,
      carbs: 66.3,
      fat: 14.1,
      fiber: 10.6,
    });
  });

  it("computes cooked per-100g and portion macros, handling zero weight safely", () => {
    const total = { calories: 600, protein: 40, carbs: 60, fat: 20, fiber: 10 };

    expect(calculateCookedNutritionPer100g(total, 0)).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
    });

    const per100g = calculateCookedNutritionPer100g(total, 400);
    expect(per100g).toEqual({
      calories: 150,
      protein: 10,
      carbs: 15,
      fat: 5,
      fiber: 2.5,
    });

    expect(calculatePortionNutrition(per100g, 250)).toEqual({
      calories: 375,
      protein: 25,
      carbs: 37.5,
      fat: 12.5,
      fiber: 6.3,
    });
  });

  it("calculates per-serving macros and falls back when servings <= 0", () => {
    const total = { calories: 500, protein: 30, carbs: 50, fat: 15, fiber: 8 };
    expect(calculateNutritionPerServing(total, 2)).toEqual({
      calories: 250,
      protein: 15,
      carbs: 25,
      fat: 7.5,
      fiber: 4,
    });
    expect(calculateNutritionPerServing(total, 0)).toEqual(total);
  });

  it("normalizes numeric, string, and Decimal-like Prisma inputs in calculateRecipeNutritionData", () => {
    const decimal = (v: number) => ({ toString: () => String(v) });
    expect(calculateRecipeNutritionData({ ingredients: [] })).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
    });

    expect(
      calculateRecipeNutritionData({
        ingredients: [
          {
            ingredientId: "ing-1",
            quantityGrams: decimal(150),
            ingredient: {
              caloriesPer100g: "200",
              proteinPer100g: decimal(10),
              carbsPer100g: 20,
              fatPer100g: "5",
              fiberPer100g: null,
            },
          },
        ],
      })
    ).toEqual({
      calories: 300,
      protein: 15,
      carbs: 30,
      fat: 7.5,
      fiber: 0,
    });
  });
});
