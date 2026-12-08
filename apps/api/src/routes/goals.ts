import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { DailyGoalSchema } from "@dvktrack/shared/schemas";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

const DEFAULT_GOAL = {
  goalType: "WEIGHT_LOSS" as const,
  calories: 2200,
  maintenanceCalories: 2850,
  protein: 150,
  carbs: 230,
  fat: 65,
  fiber: 30,
};

export const goalsRoute = new Hono<AppEnv>()
  .use("*", requireAuth)
  .get("/", async (context) => {
    const userId = context.var.userId;
    const db = context.var.db;

    let goal = await db.dailyGoal.findUnique({ where: { userId } });
    if (!goal) {
      goal = await db.dailyGoal.create({
        data: { userId, ...DEFAULT_GOAL },
      });
    }

    return context.json({
      id: goal.id,
      goalType: goal.goalType ?? "WEIGHT_LOSS",
      calories: Number(goal.calories),
      maintenanceCalories: Number(goal.maintenanceCalories ?? 2850),
      protein: Number(goal.protein),
      carbs: Number(goal.carbs),
      fat: Number(goal.fat),
      fiber: Number(goal.fiber),
      updatedAt: goal.updatedAt,
    });
  })
  .put("/", zValidator("json", DailyGoalSchema), async (context) => {
    const userId = context.var.userId;
    const data = context.req.valid("json");
    const db = context.var.db;

    const goal = await db.dailyGoal.upsert({
      where: { userId },
      update: {
        goalType: data.goalType,
        calories: data.calories,
        maintenanceCalories: data.maintenanceCalories ?? 2850,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        fiber: data.fiber,
      },
      create: {
        userId,
        goalType: data.goalType,
        calories: data.calories,
        maintenanceCalories: data.maintenanceCalories ?? 2850,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        fiber: data.fiber,
      },
    });

    return context.json({
      id: goal.id,
      goalType: goal.goalType ?? "WEIGHT_LOSS",
      calories: Number(goal.calories),
      maintenanceCalories: Number(goal.maintenanceCalories ?? 2850),
      protein: Number(goal.protein),
      carbs: Number(goal.carbs),
      fat: Number(goal.fat),
      fiber: Number(goal.fiber),
      updatedAt: goal.updatedAt,
    });
  });
