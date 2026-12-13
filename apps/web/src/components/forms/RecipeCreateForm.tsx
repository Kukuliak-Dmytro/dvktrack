"use client";

import { useState, useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronsUpDownIcon,
  Loader2,
  PlusIcon,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  CreateRecipe,
  CreateRecipeSchema,
  PaginatedIngredientsResponse,
  IngredientResponse,
} from "@dvktrack/shared/schemas";
import {
  calculateRecipeNutrition,
  calculateCookedNutritionPer100g,
  RecipeIngredient,
} from "@dvktrack/shared/calculations";
import { useCreateRecipe } from "@/app/hooks/useRecipes";
import { useIngredients } from "@/app/hooks/useIngredients";
import { getIngredient } from "@/app/services/ingredients";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { IngredientCreateForm } from "./IngredientCreateForm";

export function RecipeCreateForm({ children }: { children: React.ReactNode }) {
  const t = useTranslations("recipes");
  const tToast = useTranslations("toast");
  const tMeals = useTranslations("meals");
  const tCommon = useTranslations("common");
  const tIng = useTranslations("ingredients");

  const [isOpen, setIsOpen] = useState(false);
  const [openIngredientIndex, setOpenIngredientIndex] = useState<number | null>(
    null
  );
  const [searchIngredient, setSearchIngredient] = useState("");
  const { mutate: createRecipe, isPending } = useCreateRecipe();
  const { data: ingredientsData, isFetching } = useIngredients({
    search: searchIngredient,
    limit: 50,
  });
  const filteredIngredients = ingredientsData?.pages.flatMap(
    (page: PaginatedIngredientsResponse) => page.data
  );
  const queryClient = useQueryClient();
  const [selectedIngredients, setSelectedIngredients] = useState<
    Record<string, { id: string; name: string }>
  >({});
  const [fetchedIngredientsCache, setFetchedIngredientsCache] = useState<
    Record<string, IngredientResponse>
  >({});

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(CreateRecipeSchema),
    defaultValues: {
      name: "",
      description: "",
      instructions: "",
      servings: 1,
      cookedWeightGrams: undefined,
      status: "RECENT" as const,
      ingredients: [{ ingredientId: "", quantityGrams: 100 }],
    },
  });

  const onSubmit = (data: CreateRecipe) => {
    createRecipe(data, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["recipes"] });
        toast.success(tToast("recipeCreated"));
        reset();
        setSelectedIngredients({});
        setIsOpen(false);
      },
      onError: () => {
        toast.error(tToast("recipeCreateFailed", { name: data.name }));
      },
    });
  };

  const { fields, append, remove } = useFieldArray({
    control,
    name: "ingredients",
  });

  const watchedIngredients = watch("ingredients");
  const watchedCookedWeight = watch("cookedWeightGrams");

  useEffect(() => {
    const fetchMissingIngredients = async () => {
      if (!watchedIngredients || watchedIngredients.length === 0) return;

      const allIngredientIds = watchedIngredients
        .map((ing) => ing.ingredientId)
        .filter(Boolean);

      const missingIds = allIngredientIds.filter((id) => {
        if (fetchedIngredientsCache[id]) return false;
        if (
          ingredientsData?.pages.some((page: PaginatedIngredientsResponse) =>
            page.data.some((ing: IngredientResponse) => ing.id === id)
          )
        ) {
          return false;
        }
        return true;
      });

      if (missingIds.length > 0) {
        const results = await Promise.all(
          missingIds.map((id) => getIngredient(id).catch(() => null))
        );
        setFetchedIngredientsCache((prev) => {
          const next = { ...prev };
          results.forEach((ing) => {
            if (ing && ing.id) next[ing.id] = ing;
          });
          return next;
        });
      }
    };

    fetchMissingIngredients();
  }, [watchedIngredients, ingredientsData, fetchedIngredientsCache]);

  const allIngredients =
    ingredientsData?.pages.flatMap(
      (page: PaginatedIngredientsResponse) => page.data
    ) || [];

  const ingredientsWithNutrition = (watchedIngredients || [])
    .filter((ing) => ing.ingredientId && Number(ing.quantityGrams) > 0)
    .map((ingredient) => {
      const ingredientData =
        fetchedIngredientsCache[ingredient.ingredientId] ||
        allIngredients.find(
          (ing: IngredientResponse) => ing.id === ingredient.ingredientId
        );

      if (!ingredientData) return null;

      return {
        ingredientId: ingredient.ingredientId,
        quantityGrams: Number(ingredient.quantityGrams),
        nutritionalData: {
          calories: Number(ingredientData.caloriesPer100g),
          protein: Number(ingredientData.proteinPer100g),
          carbs: Number(ingredientData.carbsPer100g),
          fat: Number(ingredientData.fatPer100g),
          fiber: Number(ingredientData.fiberPer100g || 0),
        },
      };
    })
    .filter((i): i is RecipeIngredient => i !== null);

  const totalRawWeight = ingredientsWithNutrition.reduce(
    (sum, i) => sum + i.quantityGrams,
    0
  );

  const totalRawNutrition =
    ingredientsWithNutrition.length > 0
      ? calculateRecipeNutrition(ingredientsWithNutrition)
      : null;

  const finalCookedWeight =
    Number(watchedCookedWeight) > 0
      ? Number(watchedCookedWeight)
      : totalRawWeight;

  const cookedNutritionPer100g =
    totalRawNutrition && finalCookedWeight > 0
      ? calculateCookedNutritionPer100g(totalRawNutrition, finalCookedWeight)
      : null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[65vh] flex flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("createNew")}</DialogTitle>
          <DialogDescription>{t("createNewDescription")}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col flex-1 min-h-0 gap-4">
          <div className="shrink-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="create-recipe-name"
                className="text-xs font-medium text-foreground">
                {t("recipeName")}
              </Label>
              <Input
                type="text"
                id="create-recipe-name"
                maxLength={250}
                {...register("name")}
                placeholder={t("recipeNamePlaceholder")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="create-recipe-weight"
                className="text-xs font-medium text-foreground">
                {t("cookedWeightGrams")}
              </Label>
              <Input
                variant="number"
                id="create-recipe-weight"
                {...register("cookedWeightGrams")}
                placeholder={t("cookedWeightPlaceholder")}
              />
              {errors.cookedWeightGrams && (
                <p className="text-xs text-destructive">
                  {errors.cookedWeightGrams.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="create-recipe-description"
              className="text-xs font-medium text-foreground">
              {t("description")}
            </Label>
            <Textarea
              id="create-recipe-description"
              maxLength={100}
              {...register("description")}
              placeholder={t("descriptionPlaceholder")}
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="create-recipe-instructions"
              className="text-xs font-medium text-foreground">
              {t("instructions")}
            </Label>
            <Textarea
              id="create-recipe-instructions"
              {...register("instructions")}
              placeholder={t("instructionsPlaceholder")}
              className="max-h-36 overflow-y-auto"
            />
          </div>
          </div>

          <Separator className="shrink-0 bg-border/60" />

          <div className="flex flex-col flex-1 min-h-0 gap-3">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {t("ingredients")}
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t("rawWeightSummary", { raw: totalRawWeight })}
                  {Number(watchedCookedWeight) > 0 && (
                    <>
                      {" → "}
                      {t("cookedWeight")}:{" "}
                      <span className="font-medium text-foreground">
                        {String(watchedCookedWeight)} {tMeals("grams")}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ ingredientId: "", quantityGrams: 100 })}>
                <PlusIcon className="h-3.5 w-3.5" />
                {t("addIngredient")}
              </Button>
            </div>

            {errors.ingredients?.root?.message && (
              <p className="shrink-0 text-xs text-destructive">
                {errors.ingredients.root.message}
              </p>
            )}

            {fields.length > 0 && (
              <div className="shrink-0 grid grid-cols-[1fr_92px_36px] gap-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("ingredients")}
                </Label>
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("weightGrams")}
                </Label>
                <span />
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {fields.map((field, index) => {
                const currentId =
                  watchedIngredients?.[index]?.ingredientId ||
                  field.ingredientId;
                const ingName =
                  selectedIngredients[currentId]?.name ||
                  fetchedIngredientsCache[currentId]?.name ||
                  allIngredients.find((ing) => ing.id === currentId)?.name ||
                  t("selectIngredient");

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-[1fr_92px_auto] gap-2 items-center">
                    <div className="min-w-0">
                      <Popover
                        open={openIngredientIndex === index}
                        onOpenChange={(isOpenState) => {
                          setOpenIngredientIndex(isOpenState ? index : null);
                          if (isOpenState) setSearchIngredient("");
                        }}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between font-normal">
                            <span className="truncate">{ingName}</span>
                            <ChevronsUpDownIcon className="h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[320px] p-0" align="start">
                          <div className="flex flex-col">
                            <div className="flex items-center border-b border-border/60 px-3">
                              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                              <input
                                className="flex h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                                placeholder={t("searchIngredientPlaceholder")}
                                value={searchIngredient}
                                onChange={(e) =>
                                  setSearchIngredient(e.target.value)
                                }
                              />
                            </div>
                            <div className="max-h-[220px] overflow-y-auto p-1">
                              {filteredIngredients &&
                              filteredIngredients.length > 0 ? (
                                filteredIngredients.map((ing) => (
                                  <button
                                    key={ing.id}
                                    type="button"
                                    className="w-full flex items-center justify-between px-2.5 py-2 text-sm rounded-[8px] text-left hover:bg-secondary transition-colors"
                                    onClick={() => {
                                      if (ing.id) {
                                        setSelectedIngredients((prev) => ({
                                          ...prev,
                                          [ing.id!]: {
                                            id: ing.id!,
                                            name: ing.name,
                                          },
                                        }));
                                        setValue(
                                          `ingredients.${index}.ingredientId`,
                                          ing.id,
                                          { shouldDirty: true, shouldValidate: true }
                                        );
                                      }
                                      setOpenIngredientIndex(null);
                                    }}>
                                    <span className="font-medium truncate">
                                      {ing.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground tabular-nums shrink-0 ml-2">
                                      {Number(ing.caloriesPer100g).toFixed(0)}{" "}
                                      {tMeals("kcal")}
                                    </span>
                                  </button>
                                ))
                              ) : (
                                <div className="py-4 text-center text-xs text-muted-foreground">
                                  {isFetching
                                    ? t("searching")
                                    : t("nothingFound")}
                                </div>
                              )}
                            </div>
                            <div className="border-t border-border/60 p-1.5">
                              <IngredientCreateForm>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="w-full text-xs">
                                  + {tIng("createNew")}
                                </Button>
                              </IngredientCreateForm>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div>
                      <Input
                        variant="number"
                        {...register(`ingredients.${index}.quantityGrams`)}
                        placeholder="100"
                      />
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={tCommon("delete")}
                      onClick={() => remove(index)}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive-container">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {cookedNutritionPer100g && (
            <div className="shrink-0 space-y-2">
              <Label className="text-xs font-medium text-foreground">
                {t("nutritionPer100gCooked")}
              </Label>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border/80 bg-secondary/40 px-3 py-2.5 tabular-nums">
                <span className="text-base font-semibold text-primary">
                  {Math.round(cookedNutritionPer100g.calories)} {tMeals("kcal")}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tMeals("proteinAbbr")}{" "}
                  {Number(cookedNutritionPer100g.protein).toFixed(1)}
                  <span className="mx-1.5 text-muted-foreground/30">|</span>
                  {tMeals("fatAbbr")}{" "}
                  {Number(cookedNutritionPer100g.fat).toFixed(1)}
                  <span className="mx-1.5 text-muted-foreground/30">|</span>
                  {tMeals("carbsAbbr")}{" "}
                  {Number(cookedNutritionPer100g.carbs).toFixed(1)}
                  <span className="mx-1.5 text-muted-foreground/30">|</span>
                  {tMeals("fiberAbbr")}{" "}
                  {Number(cookedNutritionPer100g.fiber || 0).toFixed(1)}
                </span>
              </div>
            </div>
          )}

          <div className="shrink-0 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setIsOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("createRecipe")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
