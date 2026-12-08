import { api, unwrapJson } from "@/lib/api-client";
import {
  CreateFoodLogEntry,
  FoodLogEntryResponse,
  UpdateFoodLogEntry,
} from "@dvktrack/shared/schemas";

export interface FoodLogDayData {
  date: string;
  entries: FoodLogEntryResponse[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
}

export const getFoodLog = async (dateStr?: string): Promise<FoodLogDayData> => {
  const res = await api.api["food-log"].$get({
    query: dateStr ? { date: dateStr } : {},
  });
  return unwrapJson<FoodLogDayData>(res);
};

export const createFoodLogEntry = async (
  entry: CreateFoodLogEntry
): Promise<FoodLogEntryResponse> => {
  const res = await api.api["food-log"].$post({ json: entry });
  return unwrapJson<FoodLogEntryResponse>(res);
};

export const updateFoodLogEntry = async (
  id: string,
  entry: UpdateFoodLogEntry
): Promise<FoodLogEntryResponse> => {
  const res = await api.api["food-log"][":id"].$patch({
    param: { id },
    json: entry,
  });
  return unwrapJson<FoodLogEntryResponse>(res);
};

export const deleteFoodLogEntry = async (id: string): Promise<void> => {
  const res = await api.api["food-log"][":id"].$delete({ param: { id } });
  await unwrapJson<unknown>(res);
};

export interface DaySummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  entryCount: number;
  status: "DEFICIT" | "MAINTENANCE" | "SURPLUS";
  caloriesPct: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  fiberPct: number;
  deficitVsTarget: number;
  deficitVsMaintenance: number;
}

export interface FoodLogSummaryResponse {
  days: DaySummary[];
  goals: {
    goalType: "WEIGHT_LOSS" | "MUSCLE_GAIN" | "MAINTENANCE";
    calories: number;
    maintenanceCalories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    maintenancePct: number;
  };
  stats: {
    totalLoggedDays: number;
    cumulativeMaintenanceDeficit: number;
    estimatedFatLossKg: number;
    averageCalories: number;
    deficitDays: number;
    maintenanceDays: number;
    surplusDays: number;
  };
}

export const getFoodLogSummary = async (
  startDate?: string,
  endDate?: string
): Promise<FoodLogSummaryResponse> => {
  const res = await api.api["food-log"].summary.$get({
    query: {
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    },
  });
  return unwrapJson<FoodLogSummaryResponse>(res);
};
