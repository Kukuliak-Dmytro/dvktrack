"use client";

import { Fragment, useState } from "react";
import { MealType, IngredientResponse } from "@dvktrack/shared/schemas";
import { useCreateFoodLogEntry } from "@/app/hooks/useFoodLog";
import { useRecipes } from "@/app/hooks/useRecipes";
import { useIngredients } from "@/app/hooks/useIngredients";
import {
  calculateRecipeNutritionData,
  calculateCookedNutritionPer100g,
  calculatePortionNutrition,
} from "@dvktrack/shared/calculations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Utensils, Sparkles, Apple, Search, Loader2, Check } from "lucide-react";
import { useTranslations } from "next-intl";

interface AddFoodModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  mealType: MealType;
  mealTitle: string;
}

export function AddFoodModal({
  isOpen,
  onOpenChange,
  date,
  mealType,
  mealTitle,
}: AddFoodModalProps) {
  const t = useTranslations("addFoodModal");
  const tCommon = useTranslations("common");
  const tMeals = useTranslations("meals");
  const [activeTab, setActiveTab] = useState<"RECENT" | "CUSTOM" | "INGREDIENT">(
    "RECENT"
  );
  const { mutate: createEntry, isPending } = useCreateFoodLogEntry();

  // Tab 1: Recent Dishes state (string weight so user can clear freely)
  const { data: recentRecipesData } = useRecipes({ status: "RECENT" });
  const recentDishes = recentRecipesData?.recipes || [];
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>("");
  const [dishPortionGrams, setDishPortionGrams] = useState<string>("200");

  // Tab 2: Custom / One-time state
  const [customName, setCustomName] = useState("");
  const [customWeight, setCustomWeight] = useState("");
  const [customCalories, setCustomCalories] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customFat, setCustomFat] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFiber, setCustomFiber] = useState("");

  // Tab 3: Ingredient search state
  const [ingredientSearch, setIngredientSearch] = useState("");
  const { data: ingredientsData, isFetching: isSearchingIngredients } =
    useIngredients({
      search: ingredientSearch,
      limit: 20,
    });
  const ingredientsList = ingredientsData?.pages.flatMap((p) => p.data) || [];
  const [selectedIngredient, setSelectedIngredient] =
    useState<IngredientResponse | null>(null);
  const [ingredientPortionGrams, setIngredientPortionGrams] =
    useState<string>("100");

  const parsePositive = (raw: string) => {
    const num = Number(raw);
    return raw.trim() !== "" && Number.isFinite(num) && num > 0 ? num : 0;
  };

  const parseNonNegative = (raw: string) => {
    const num = Number(raw);
    return raw.trim() !== "" && Number.isFinite(num) && num >= 0 ? num : 0;
  };

  const safeDishGrams = parsePositive(dishPortionGrams);
  const safeIngredientGrams = parsePositive(ingredientPortionGrams);

  // Calculate selected recipe nutrition
  const selectedRecipe = recentDishes.find((r) => r.id === selectedRecipeId);
  let recipePer100g = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  let recipePortionNutrition = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
  };

  if (selectedRecipe) {
    const rawTotal = calculateRecipeNutritionData(selectedRecipe);
    const totalRawWeight = (selectedRecipe.ingredients || []).reduce(
      (sum, i) => sum + Number(i.quantityGrams),
      0
    );
    const cookedWeight = selectedRecipe.cookedWeightGrams
      ? Number(selectedRecipe.cookedWeightGrams)
      : totalRawWeight;

    recipePer100g =
      cookedWeight > 0
        ? calculateCookedNutritionPer100g(rawTotal, cookedWeight)
        : rawTotal;

    recipePortionNutrition = calculatePortionNutrition(
      recipePer100g,
      safeDishGrams
    );
  }

  // Calculate selected ingredient portion nutrition
  let ingredientPortionNutrition = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
  };
  if (selectedIngredient) {
    const per100 = {
      calories: Number(selectedIngredient.caloriesPer100g),
      protein: Number(selectedIngredient.proteinPer100g),
      fat: Number(selectedIngredient.fatPer100g),
      carbs: Number(selectedIngredient.carbsPer100g),
      fiber: Number(selectedIngredient.fiberPer100g || 0),
    };
    ingredientPortionNutrition = calculatePortionNutrition(
      per100,
      safeIngredientGrams
    );
  }

  const handleAddRecentDish = () => {
    if (!selectedRecipe || safeDishGrams <= 0) return;
    createEntry(
      {
        date,
        mealType,
        name: selectedRecipe.name,
        recipeId: selectedRecipe.id,
        weightGrams: safeDishGrams,
        calories: recipePortionNutrition.calories,
        protein: recipePortionNutrition.protein,
        fat: recipePortionNutrition.fat,
        carbs: recipePortionNutrition.carbs,
        fiber: recipePortionNutrition.fiber,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          setSelectedRecipeId("");
        },
      }
    );
  };

  const handleAddCustom = () => {
    if (!customName.trim()) return;
    const parsedWeight = parsePositive(customWeight);
    createEntry(
      {
        date,
        mealType,
        name: customName.trim(),
        weightGrams: parsedWeight > 0 ? parsedWeight : null,
        calories: parseNonNegative(customCalories),
        protein: parseNonNegative(customProtein),
        fat: parseNonNegative(customFat),
        carbs: parseNonNegative(customCarbs),
        fiber: parseNonNegative(customFiber),
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          setCustomName("");
          setCustomWeight("");
          setCustomCalories("");
          setCustomProtein("");
          setCustomFat("");
          setCustomCarbs("");
          setCustomFiber("");
        },
      }
    );
  };

  const handleAddIngredient = () => {
    if (!selectedIngredient || safeIngredientGrams <= 0) return;
    createEntry(
      {
        date,
        mealType,
        name: selectedIngredient.name,
        ingredientId: selectedIngredient.id,
        weightGrams: safeIngredientGrams,
        calories: ingredientPortionNutrition.calories,
        protein: ingredientPortionNutrition.protein,
        fat: ingredientPortionNutrition.fat,
        carbs: ingredientPortionNutrition.carbs,
        fiber: ingredientPortionNutrition.fiber,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          setSelectedIngredient(null);
        },
      }
    );
  };

  const renderPortionPreview = (
    grams: number,
    nutrition: {
      calories: number;
      protein: number;
      fat: number;
      carbs: number;
      fiber: number;
    }
  ) => (
    <div className="space-y-2">
      <p className="text-xs font-medium text-foreground">
        {t("portionCalculated", { grams })}
      </p>
      <div className="p-3 rounded-[12px] bg-primary/5 border border-primary/20">
        <div className="flex items-baseline justify-between flex-wrap gap-2 tabular-nums">
          <span className="text-base font-bold text-foreground">
            {Math.round(nutrition.calories)} {tMeals("kcal")}
          </span>
          <div className="text-xs text-muted-foreground">
            {tMeals("proteinAbbr")}{" "}
            <b className="font-semibold text-foreground">{nutrition.protein}</b>
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fatAbbr")}{" "}
            <b className="font-semibold text-foreground">{nutrition.fat}</b>
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("carbsAbbr")}{" "}
            <b className="font-semibold text-foreground">{nutrition.carbs}</b>
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fiberAbbr")}{" "}
            <b className="font-semibold text-foreground">{nutrition.fiber}</b>
          </div>
        </div>
      </div>
    </div>
  );

  const tabs: Array<{
    value: "RECENT" | "INGREDIENT" | "CUSTOM";
    shortLabel: string;
    fullLabel: string;
    icon: typeof Utensils;
  }> = [
    {
      value: "RECENT",
      shortLabel: t("tabRecentShort"),
      fullLabel: t("tabRecent"),
      icon: Utensils,
    },
    {
      value: "INGREDIENT",
      shortLabel: t("tabIngredientShort"),
      fullLabel: t("tabIngredient"),
      icon: Apple,
    },
    {
      value: "CUSTOM",
      shortLabel: t("tabCustomShort"),
      fullLabel: t("tabCustom"),
      icon: Sparkles,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        fullScreenMobile
        className="sm:max-w-lg sm:max-h-[90vh]">
        <DialogHeader className="shrink-0 text-left pr-6">
          <DialogTitle>{mealTitle}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {/* Segmented Tab Switcher */}
        <div
          role="tablist"
          className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-secondary/70 border border-border/70 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.value)}
                className={`flex items-center justify-center gap-1.5 h-8 px-2 rounded-[10px] text-xs font-semibold border transition-all cursor-pointer ${
                  isActive
                    ? "bg-background text-primary border-border/80 shadow-sm"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/50"
                }`}>
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: RECENT DISHES */}
        {activeTab === "RECENT" && (
          <div className="flex-1 overflow-y-auto min-h-0 space-y-4">
            {recentDishes.length === 0 ? (
              <div className="p-4 text-center rounded-[12px] border border-border/80 bg-secondary/30 space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t("noRecentDishes")}
                </p>
                <p className="text-xs text-muted-foreground/70">
                  {t("noRecentHint")}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-foreground">
                    {t("selectRecentDish")}
                  </Label>
                  <div className="max-h-48 overflow-y-auto rounded-[12px] border border-border/80 bg-card overscroll-contain">
                    {recentDishes.map((dish, idx) => {
                      const isSelected = selectedRecipeId === dish.id;
                      return (
                        <Fragment key={dish.id}>
                          {idx > 0 && (
                            <div className="px-3">
                              <Separator className="bg-border/45" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedRecipeId(dish.id)}
                            className={`w-full px-3 py-2 text-left cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                              isSelected
                                ? "bg-primary/10"
                                : "hover:bg-secondary/40"
                            }`}>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium text-foreground truncate">
                                {dish.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                                {dish.cookedWeightGrams
                                  ? t("cookedWeightLabel", {
                                      weight: dish.cookedWeightGrams,
                                    })
                                  : t("noWeightSpecified")}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-primary shrink-0" />
                            )}
                          </button>
                        </Fragment>
                      );
                    })}
                  </div>
                </div>

                {selectedRecipe && (
                  <>
                    <div className="space-y-2">
                      <Label
                        htmlFor="dishPortion"
                        className="text-xs font-medium text-foreground">
                        {t("howManyGrams")}
                      </Label>
                      <div className="relative">
                        <Input
                          id="dishPortion"
                          type="number"
                          inputMode="numeric"
                          value={dishPortionGrams}
                          onChange={(e) => setDishPortionGrams(e.target.value)}
                          className="pr-8"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                          {tMeals("grams")}
                        </span>
                      </div>
                    </div>

                    {renderPortionPreview(safeDishGrams, recipePortionNutrition)}

                    <Button
                      onClick={handleAddRecentDish}
                      disabled={isPending || safeDishGrams <= 0}
                      className="w-full">
                      {isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t("adding")}
                        </>
                      ) : (
                        `${t("addDishBtn")} · ${safeDishGrams} ${tMeals("grams")}`
                      )}
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: INGREDIENT FROM DATABASE */}
        {activeTab === "INGREDIENT" && (
          <div className="flex-1 overflow-y-auto min-h-0 space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">
                {t("searchIngredientLabel")}
              </Label>
              <div className="relative">
                <Search className="pointer-events-none w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("searchIngredientPlaceholder")}
                  value={ingredientSearch}
                  onChange={(e) => setIngredientSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="max-h-48 overflow-y-auto rounded-[12px] border border-border/80 bg-card overscroll-contain">
                {ingredientsList.length > 0 ? (
                  ingredientsList.map((ing, idx) => {
                    const isSelected = selectedIngredient?.id === ing.id;
                    return (
                      <Fragment key={ing.id}>
                        {idx > 0 && (
                          <div className="px-3">
                            <Separator className="bg-border/45" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedIngredient(ing)}
                          className={`w-full px-3 py-2 text-left cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                            isSelected
                              ? "bg-primary/10"
                              : "hover:bg-secondary/40"
                          }`}>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-foreground truncate">
                              {ing.name}
                            </div>
                            <p className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                              <span className="font-semibold text-foreground">
                                {Number(ing.caloriesPer100g).toFixed(0)}{" "}
                                {tMeals("kcal")}
                              </span>
                              <span className="mx-1 text-muted-foreground/30">
                                |
                              </span>
                              {tMeals("proteinAbbr")}{" "}
                              {Number(ing.proteinPer100g).toFixed(0)}
                              <span className="mx-1 text-muted-foreground/30">
                                |
                              </span>
                              {tMeals("fatAbbr")}{" "}
                              {Number(ing.fatPer100g).toFixed(0)}
                              <span className="mx-1 text-muted-foreground/30">
                                |
                              </span>
                              {tMeals("carbsAbbr")}{" "}
                              {Number(ing.carbsPer100g).toFixed(0)}
                              <span className="mx-1 text-muted-foreground/30">
                                |
                              </span>
                              {tMeals("fiberAbbr")}{" "}
                              {Number(ing.fiberPer100g || 0).toFixed(0)}
                            </p>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-primary shrink-0" />
                          )}
                        </button>
                      </Fragment>
                    );
                  })
                ) : (
                  <div className="p-4 text-center text-xs text-muted-foreground">
                    {isSearchingIngredients ? tCommon("loading") : tCommon("no")}
                  </div>
                )}
              </div>
            </div>

            {selectedIngredient && (
              <>
                <div className="space-y-2">
                  <Label
                    htmlFor="ingPortion"
                    className="text-xs font-medium text-foreground">
                    {t("ingredientWeight")}
                  </Label>
                  <div className="relative">
                    <Input
                      id="ingPortion"
                      type="number"
                      inputMode="numeric"
                      value={ingredientPortionGrams}
                      onChange={(e) =>
                        setIngredientPortionGrams(e.target.value)
                      }
                      className="pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                      {tMeals("grams")}
                    </span>
                  </div>
                </div>

                {renderPortionPreview(
                  safeIngredientGrams,
                  ingredientPortionNutrition
                )}

                <Button
                  onClick={handleAddIngredient}
                  disabled={isPending || safeIngredientGrams <= 0}
                  className="w-full">
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t("adding")}
                    </>
                  ) : (
                    `${t("addIngredientBtn")} · ${safeIngredientGrams} ${tMeals("grams")}`
                  )}
                </Button>
              </>
            )}
          </div>
        )}

        {/* TAB 3: ONE-TIME CUSTOM FOOD */}
        {activeTab === "CUSTOM" && (
          <div className="flex-1 overflow-y-auto min-h-0 space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="customName"
                className="text-xs font-medium text-foreground">
                {t("customDishName")}
              </Label>
              <Input
                id="customName"
                placeholder={t("customDishPlaceholder")}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="customWeight"
                  className="text-xs font-medium text-foreground">
                  {t("customPortionWeight")}
                </Label>
                <Input
                  id="customWeight"
                  type="number"
                  inputMode="numeric"
                  placeholder={tMeals("grams")}
                  value={customWeight}
                  onChange={(e) => setCustomWeight(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="customCalories"
                  className="text-xs font-medium text-foreground">
                  {t("customCalories")}
                </Label>
                <Input
                  id="customCalories"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-2">
                <Label
                  htmlFor="customProtein"
                  className="text-xs font-medium text-foreground">
                  {t("customProtein")}
                </Label>
                <Input
                  id="customProtein"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="customFat"
                  className="text-xs font-medium text-foreground">
                  {t("customFat")}
                </Label>
                <Input
                  id="customFat"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={customFat}
                  onChange={(e) => setCustomFat(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="customCarbs"
                  className="text-xs font-medium text-foreground">
                  {t("customCarbs")}
                </Label>
                <Input
                  id="customCarbs"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="customFiber"
                  className="text-xs font-medium text-foreground">
                  {t("customFiber")}
                </Label>
                <Input
                  id="customFiber"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={customFiber}
                  onChange={(e) => setCustomFiber(e.target.value)}
                />
              </div>
            </div>

            <Button
              onClick={handleAddCustom}
              disabled={isPending || !customName.trim()}
              className="w-full">
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("adding")}
                </>
              ) : (
                t("addCustomBtn")
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
