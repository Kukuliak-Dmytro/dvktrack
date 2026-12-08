import { api, toQueryRecord, unwrapJson } from "@/lib/api-client";
import {
  CreateIngredient,
  IngredientQuery,
  IngredientQuerySchema,
  IngredientResponse,
  IngredientResponseSchema,
  PaginatedIngredientsResponse,
  PaginatedIngredientsResponseSchema,
  UpdateIngredient,
} from "@dvktrack/shared/schemas";

export const getIngredients = async (
  params: Partial<IngredientQuery> = {}
): Promise<PaginatedIngredientsResponse> => {
  const validatedParams = IngredientQuerySchema.partial().parse(params);
  const res = await api.api.ingredients.$get({
    query: toQueryRecord(validatedParams),
  });
  const data = await unwrapJson<unknown>(res);
  return PaginatedIngredientsResponseSchema.parse(data);
};

export const createIngredient = async (
  ingredient: CreateIngredient
): Promise<IngredientResponse> => {
  const res = await api.api.ingredients.$post({ json: ingredient });
  const data = await unwrapJson<unknown>(res);
  return IngredientResponseSchema.parse(data);
};

export const getIngredient = async (id: string): Promise<IngredientResponse> => {
  const res = await api.api.ingredients[":id"].$get({ param: { id } });
  const data = await unwrapJson<unknown>(res);
  return IngredientResponseSchema.parse(data);
};

export const updateIngredient = async (
  id: string,
  ingredient: UpdateIngredient
): Promise<IngredientResponse> => {
  const res = await api.api.ingredients[":id"].$patch({
    param: { id },
    json: ingredient,
  });
  const data = await unwrapJson<unknown>(res);
  return IngredientResponseSchema.parse(data);
};

export const deleteIngredient = async (id: string): Promise<void> => {
  const res = await api.api.ingredients[":id"].$delete({ param: { id } });
  await unwrapJson<unknown>(res);
};
