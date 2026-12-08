import { api, unwrapJson } from "@/lib/api-client";
import { DailyGoal, DailyGoalResponse } from "@dvktrack/shared/schemas";

export const getDailyGoal = async (): Promise<DailyGoalResponse> => {
  const res = await api.api.goals.$get();
  return unwrapJson<DailyGoalResponse>(res);
};

export const updateDailyGoal = async (
  goal: DailyGoal
): Promise<DailyGoalResponse> => {
  const res = await api.api.goals.$put({ json: goal });
  return unwrapJson<DailyGoalResponse>(res);
};
