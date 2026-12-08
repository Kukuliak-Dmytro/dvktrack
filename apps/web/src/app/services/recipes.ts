import { api, toQueryRecord, unwrapJson } from "@/lib/api-client";
import {
  CreateRecipe,
  UpdateRecipe,
  RecipeResponse,
  RecipeResponseSchema,
  RecipeQuery,
  RecipeQuerySchema,
} from "@dvktrack/shared/schemas";

export const getRecipes = async (
  filters: Partial<RecipeQuery> = {}
): Promise<{ data: RecipeResponse[]; totalRecipes: number }> => {
  const validatedParams = RecipeQuerySchema.partial().parse(filters);
  const res = await api.api.recipes.$get({
    query: toQueryRecord(validatedParams),
  });
  const responseData = await unwrapJson<{ data: unknown[]; totalRecipes: number }>(res);
  return {
    data: RecipeResponseSchema.array().parse(responseData.data),
    totalRecipes: responseData.totalRecipes,
  };
};

export const getRecipe = async (id: string): Promise<RecipeResponse> => {
  const res = await api.api.recipes[":id"].$get({ param: { id } });
  const data = await unwrapJson<unknown>(res);
  return RecipeResponseSchema.parse(data);
};

export const createRecipe = async (recipe: CreateRecipe): Promise<RecipeResponse> => {
  const res = await api.api.recipes.$post({ json: recipe });
  const data = await unwrapJson<unknown>(res);
  return RecipeResponseSchema.parse(data);
};

export const updateRecipe = async (
  id: string,
  recipe: UpdateRecipe
): Promise<RecipeResponse> => {
  const res = await api.api.recipes[":id"].$patch({
    param: { id },
    json: recipe,
  });
  const data = await unwrapJson<unknown>(res);
  return RecipeResponseSchema.parse(data);
};

export const deleteRecipe = async (id: string): Promise<void> => {
  const res = await api.api.recipes[":id"].$delete({ param: { id } });
  await unwrapJson<unknown>(res);
};

export const toggleFavorite = async (
  id: string,
  isFavorite: boolean
): Promise<RecipeResponse> => {
  const res = await api.api.recipes[":id"].$patch({
    param: { id },
    json: { isFavorite },
  });
  const data = await unwrapJson<unknown>(res);
  return RecipeResponseSchema.parse(data);
};

export const toggleRecipeStatus = async (
  id: string,
  status: "RECENT" | "ARCHIVED"
): Promise<RecipeResponse> => {
  const res = await api.api.recipes[":id"].$patch({
    param: { id },
    json: { status },
  });
  const data = await unwrapJson<unknown>(res);
  return RecipeResponseSchema.parse(data);
};
