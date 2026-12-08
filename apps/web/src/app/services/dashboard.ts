import { api, unwrapJson } from "@/lib/api-client";
import { z } from "zod";

export const DashboardResponseSchema = z.object({
  totalRecipes: z.number().optional(),
  recentRecipes: z.array(z.any()).optional(),
}).passthrough();

export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;

export const getDashboardData = async (): Promise<DashboardResponse> => {
  const res = await api.api.dashboard.$get();
  return unwrapJson<DashboardResponse>(res);
};
