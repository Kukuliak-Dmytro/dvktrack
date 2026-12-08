import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  CreateFoodLogEntrySchema,
  UpdateFoodLogEntrySchema,
} from "@dvktrack/shared/schemas";
import { optionalAuth, requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

const round1 = (val: number) => Math.round(val * 10) / 10;

function parseUtcDate(dateStr?: string | null): Date {
  if (dateStr) {
    const dateOnly = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
    const [year, month, day] = dateOnly.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export const foodLogRoute = new Hono<AppEnv>()
  .get("/", optionalAuth, async (context) => {
    const userId = context.var.userId;
    const queryDate = parseUtcDate(context.req.query("date"));

    if (!userId) {
      return context.json({
        date: queryDate.toISOString().split("T")[0],
        entries: [],
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
      });
    }

    const nextDay = new Date(queryDate.getTime() + 24 * 60 * 60 * 1000);

    const entries = await context.var.db.foodLogEntry.findMany({
      where: {
        userId,
        date: {
          gte: queryDate,
          lt: nextDay,
        },
      },
      include: {
        recipe: {
          select: { id: true, name: true, cookedWeightGrams: true, status: true },
        },
        ingredient: {
          select: { id: true, name: true, category: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const totals = entries.reduce(
      (acc, entry) => ({
        calories: round1(acc.calories + Number(entry.calories)),
        protein: round1(acc.protein + Number(entry.protein)),
        carbs: round1(acc.carbs + Number(entry.carbs)),
        fat: round1(acc.fat + Number(entry.fat)),
        fiber: round1(acc.fiber + Number(entry.fiber)),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );

    return context.json({
      date: queryDate.toISOString().split("T")[0],
      entries,
      totals,
    });
  })
  .post("/", requireAuth, zValidator("json", CreateFoodLogEntrySchema), async (context) => {
    const data = context.req.valid("json");
    const entry = await context.var.db.foodLogEntry.create({
      data: {
        userId: context.var.userId,
        date: parseUtcDate(data.date),
        mealType: data.mealType,
        name: data.name,
        recipeId: data.recipeId || null,
        ingredientId: data.ingredientId || null,
        weightGrams: data.weightGrams ?? null,
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        fiber: data.fiber || 0,
      },
      include: {
        recipe: {
          select: { id: true, name: true, cookedWeightGrams: true, status: true },
        },
        ingredient: {
          select: { id: true, name: true },
        },
      },
    });
    return context.json(entry, 201);
  })
  .get("/summary", optionalAuth, async (context) => {
    const userId = context.var.userId;
    const db = context.var.db;
    const startDateParam = context.req.query("startDate");
    const endDateParam = context.req.query("endDate");

    const whereClause: {
      userId: string | null;
      date?: { gte?: Date; lte?: Date };
    } = { userId: userId ?? null };

    if (startDateParam || endDateParam) {
      whereClause.date = {
        ...(startDateParam && { gte: parseUtcDate(startDateParam) }),
        ...(endDateParam && { lte: parseUtcDate(endDateParam) }),
      };
    }

    const [goal, entries] = await Promise.all([
      userId ? db.dailyGoal.findUnique({ where: { userId } }) : Promise.resolve(null),
      db.foodLogEntry.findMany({
        where: whereClause,
        orderBy: { date: "asc" },
      }),
    ]);

    const targetCalories = Number(goal?.calories ?? 2200);
    const maintenanceCalories = Number(goal?.maintenanceCalories ?? 2850);
    const targetProtein = Number(goal?.protein ?? 150);
    const targetCarbs = Number(goal?.carbs ?? 230);
    const targetFat = Number(goal?.fat ?? 65);
    const targetFiber = Number(goal?.fiber ?? 30);

    const byDateMap = new Map<
      string,
      { calories: number; protein: number; carbs: number; fat: number; fiber: number; entryCount: number }
    >();

    for (const entry of entries) {
      const dateKey = entry.date.toISOString().split("T")[0];
      const existing = byDateMap.get(dateKey) ?? {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        entryCount: 0,
      };
      existing.calories += Number(entry.calories);
      existing.protein += Number(entry.protein);
      existing.carbs += Number(entry.carbs);
      existing.fat += Number(entry.fat);
      existing.fiber += Number(entry.fiber);
      existing.entryCount += 1;
      byDateMap.set(dateKey, existing);
    }

    const days = Array.from(byDateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, vals]) => {
        const cal = round1(vals.calories);
        const p = round1(vals.protein);
        const c = round1(vals.carbs);
        const f = round1(vals.fat);
        const fib = round1(vals.fiber);

        let status: "DEFICIT" | "MAINTENANCE" | "SURPLUS" = "DEFICIT";
        if (cal > maintenanceCalories) status = "SURPLUS";
        else if (cal > targetCalories) status = "MAINTENANCE";

        return {
          date: dateKey,
          calories: cal,
          protein: p,
          carbs: c,
          fat: f,
          fiber: fib,
          entryCount: vals.entryCount,
          status,
          caloriesPct: targetCalories > 0 ? round1((cal / targetCalories) * 100) : 0,
          proteinPct: targetProtein > 0 ? round1((p / targetProtein) * 100) : 0,
          carbsPct: targetCarbs > 0 ? round1((c / targetCarbs) * 100) : 0,
          fatPct: targetFat > 0 ? round1((f / targetFat) * 100) : 0,
          fiberPct: targetFiber > 0 ? round1((fib / targetFiber) * 100) : 0,
          deficitVsTarget: round1(targetCalories - cal),
          deficitVsMaintenance: round1(maintenanceCalories - cal),
        };
      });

    let totalCals = 0;
    let totalMaintDeficit = 0;
    let deficitDays = 0;
    let maintenanceDays = 0;
    let surplusDays = 0;

    for (const d of days) {
      totalCals += d.calories;
      totalMaintDeficit += d.deficitVsMaintenance;
      if (d.status === "DEFICIT") deficitDays++;
      else if (d.status === "MAINTENANCE") maintenanceDays++;
      else surplusDays++;
    }

    const totalLoggedDays = days.length;

    return context.json({
      days,
      goals: {
        goalType: (goal?.goalType as "WEIGHT_LOSS" | "MUSCLE_GAIN" | "MAINTENANCE") || "WEIGHT_LOSS",
        calories: targetCalories,
        maintenanceCalories,
        protein: targetProtein,
        carbs: targetCarbs,
        fat: targetFat,
        fiber: targetFiber,
        maintenancePct:
          targetCalories > 0 ? round1((maintenanceCalories / targetCalories) * 100) : 100,
      },
      stats: {
        totalLoggedDays,
        cumulativeMaintenanceDeficit: Math.round(totalMaintDeficit),
        estimatedFatLossKg: Math.round((totalMaintDeficit / 7700) * 100) / 100,
        averageCalories: totalLoggedDays > 0 ? Math.round(totalCals / totalLoggedDays) : 0,
        deficitDays,
        maintenanceDays,
        surplusDays,
      },
    });
  })
  .patch("/:id", requireAuth, zValidator("json", UpdateFoodLogEntrySchema), async (context) => {
    const id = context.req.param("id");
    const data = context.req.valid("json");
    const db = context.var.db;

    const existing = await db.foodLogEntry.findUnique({ where: { id } });
    if (!existing || (existing.userId && existing.userId !== context.var.userId)) {
      return context.json({ error: "Not found" }, 404);
    }

    const entry = await db.foodLogEntry.update({
      where: { id },
      data: {
        ...(data.mealType && { mealType: data.mealType }),
        ...(data.name && { name: data.name }),
        ...(data.weightGrams !== undefined && { weightGrams: data.weightGrams }),
        ...(data.calories !== undefined && { calories: data.calories }),
        ...(data.protein !== undefined && { protein: data.protein }),
        ...(data.carbs !== undefined && { carbs: data.carbs }),
        ...(data.fat !== undefined && { fat: data.fat }),
        ...(data.fiber !== undefined && { fiber: data.fiber }),
      },
    });
    return context.json(entry);
  })
  .delete("/:id", requireAuth, async (context) => {
    const id = context.req.param("id");
    const db = context.var.db;

    const existing = await db.foodLogEntry.findUnique({ where: { id } });
    if (!existing || (existing.userId && existing.userId !== context.var.userId)) {
      return context.json({ error: "Not found" }, 404);
    }

    await db.foodLogEntry.delete({ where: { id } });
    return context.json({ success: true });
  });
