"use client";

import { useState, useEffect, useMemo } from "react";
import { FoodLogEntryResponse } from "@dvktrack/shared/schemas";
import { useUpdateFoodLogEntry } from "@/app/hooks/useFoodLog";
import { calculatePortionNutrition } from "@dvktrack/shared/calculations";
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
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface EditFoodModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  entry: FoodLogEntryResponse | null;
}

export function EditFoodModal({
  isOpen,
  onOpenChange,
  entry,
}: EditFoodModalProps) {
  const t = useTranslations("editFoodModal");
  const tMeals = useTranslations("meals");
  const { mutate: updateEntry, isPending } = useUpdateFoodLogEntry();

  const isIngredientOrRecipe = Boolean(entry?.recipeId || entry?.ingredientId);

  // Grams for recipe or ingredient (string state so user can clear all digits freely)
  const [weightGrams, setWeightGrams] = useState("");

  // Custom fields
  const [customName, setCustomName] = useState("");
  const [customWeight, setCustomWeight] = useState("");
  const [customCalories, setCustomCalories] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customFat, setCustomFat] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFiber, setCustomFiber] = useState("");

  // Populate state whenever entry changes
  useEffect(() => {
    if (entry) {
      if (isIngredientOrRecipe) {
        setWeightGrams(entry.weightGrams ? String(Number(entry.weightGrams)) : "100");
      } else {
        setCustomName(entry.name);
        setCustomWeight(entry.weightGrams ? String(Number(entry.weightGrams)) : "");
        setCustomCalories(String(Number(entry.calories)));
        setCustomProtein(String(Number(entry.protein)));
        setCustomFat(String(Number(entry.fat)));
        setCustomCarbs(String(Number(entry.carbs)));
        setCustomFiber(entry.fiber ? String(Number(entry.fiber)) : "0");
      }
    }
  }, [entry, isIngredientOrRecipe]);

  // Per 100g calculated from existing entry values
  const per100g = useMemo(() => {
    if (!entry || !entry.weightGrams || Number(entry.weightGrams) <= 0) {
      return {
        calories: Number(entry?.calories || 0),
        protein: Number(entry?.protein || 0),
        fat: Number(entry?.fat || 0),
        carbs: Number(entry?.carbs || 0),
        fiber: Number(entry?.fiber || 0),
      };
    }
    const origWeight = Number(entry.weightGrams);
    return {
      calories: (Number(entry.calories) / origWeight) * 100,
      protein: (Number(entry.protein) / origWeight) * 100,
      fat: (Number(entry.fat) / origWeight) * 100,
      carbs: (Number(entry.carbs) / origWeight) * 100,
      fiber: (Number(entry.fiber || 0) / origWeight) * 100,
    };
  }, [entry]);

  const parsedWeightGrams = Number(weightGrams);
  const safeWeightGrams =
    weightGrams.trim() !== "" && Number.isFinite(parsedWeightGrams) && parsedWeightGrams > 0
      ? parsedWeightGrams
      : 0;

  // Recalculated values for the currently selected grams
  const currentCalculated = useMemo(() => {
    return calculatePortionNutrition(per100g, safeWeightGrams);
  }, [per100g, safeWeightGrams]);

  const parseNonNegative = (raw: string) => {
    const num = Number(raw);
    return raw.trim() !== "" && Number.isFinite(num) && num >= 0 ? num : 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry) return;

    if (isIngredientOrRecipe) {
      if (safeWeightGrams <= 0) return;

      updateEntry(
        {
          id: entry.id,
          entry: {
            weightGrams: safeWeightGrams,
            calories: currentCalculated.calories,
            protein: currentCalculated.protein,
            fat: currentCalculated.fat,
            carbs: currentCalculated.carbs,
            fiber: currentCalculated.fiber,
          },
        },
        {
          onSuccess: () => onOpenChange(false),
        }
      );
    } else {
      if (!customName.trim()) return;
      const parsedCustomWeight = Number(customWeight);

      updateEntry(
        {
          id: entry.id,
          entry: {
            name: customName.trim(),
            weightGrams:
              customWeight.trim() !== "" && Number.isFinite(parsedCustomWeight) && parsedCustomWeight > 0
                ? parsedCustomWeight
                : null,
            calories: parseNonNegative(customCalories),
            protein: parseNonNegative(customProtein),
            fat: parseNonNegative(customFat),
            carbs: parseNonNegative(customCarbs),
            fiber: parseNonNegative(customFiber),
          },
        },
        {
          onSuccess: () => onOpenChange(false),
        }
      );
    }
  };

  if (!entry) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {isIngredientOrRecipe ? entry.name : t("description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isIngredientOrRecipe ? (
            /* Mode 1: Recipe or Ingredient - ONLY GRAMS */
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-weight" className="text-xs font-medium text-foreground">
                  {t("weightGrams")}
                </Label>

                <div className="relative">
                  <Input
                    id="edit-weight"
                    type="number"
                    inputMode="numeric"
                    required
                    value={weightGrams}
                    onChange={(e) => setWeightGrams(e.target.value)}
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    {tMeals("grams")}
                  </span>
                </div>
              </div>

              {/* Dynamic live preview */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">
                  {t("calculatedNutrition", {
                    grams: safeWeightGrams,
                  })}
                </p>
                <div className="p-3 rounded-[12px] bg-primary/5 border border-primary/20">
                  <div className="flex items-baseline justify-between flex-wrap gap-2 tabular-nums">
                    <span className="text-base font-bold text-foreground">
                      {Math.round(currentCalculated.calories)} {tMeals("kcal")}
                    </span>
                    <div className="text-xs text-muted-foreground">
                      {tMeals("proteinAbbr")} <b className="font-semibold text-foreground">{currentCalculated.protein}</b>
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fatAbbr")} <b className="font-semibold text-foreground">{currentCalculated.fat}</b>
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("carbsAbbr")} <b className="font-semibold text-foreground">{currentCalculated.carbs}</b>
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fiberAbbr")} <b className="font-semibold text-foreground">{currentCalculated.fiber}</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Mode 2: Custom One-Time - ALL FIELDS EDITABLE */
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="custom-name" className="text-xs font-medium text-foreground">
                  {t("name")}
                </Label>
                <Input
                  id="custom-name"
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={t("namePlaceholder")}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="custom-weight" className="text-xs font-medium text-foreground">
                    {t("weightGrams")}
                  </Label>
                  <Input
                    id="custom-weight"
                    type="number"
                    inputMode="numeric"
                    value={customWeight}
                    onChange={(e) => setCustomWeight(e.target.value)}
                    placeholder={tMeals("grams")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-calories" className="text-xs font-medium text-foreground">
                    {t("calories")}
                  </Label>
                  <Input
                    id="custom-calories"
                    type="number"
                    inputMode="decimal"
                    required
                    value={customCalories}
                    onChange={(e) => setCustomCalories(e.target.value)}
                    placeholder={tMeals("kcal")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="custom-p" className="text-xs font-medium text-foreground">
                    {t("protein")}
                  </Label>
                  <Input
                    id="custom-p"
                    type="number"
                    inputMode="decimal"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-f" className="text-xs font-medium text-foreground">
                    {t("fat")}
                  </Label>
                  <Input
                    id="custom-f"
                    type="number"
                    inputMode="decimal"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-c" className="text-xs font-medium text-foreground">
                    {t("carbs")}
                  </Label>
                  <Input
                    id="custom-c"
                    type="number"
                    inputMode="decimal"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="custom-fib" className="text-xs font-medium text-foreground">
                    {t("fiber")}
                  </Label>
                  <Input
                    id="custom-fib"
                    type="number"
                    inputMode="decimal"
                    value={customFiber}
                    onChange={(e) => setCustomFiber(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}>
              {t("cancelBtn")}
            </Button>
            <Button
              type="submit"
              disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t("saving")}</span>
                </span>
              ) : (
                t("saveBtn")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
