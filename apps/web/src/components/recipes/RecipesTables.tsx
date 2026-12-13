"use client";

import { Fragment, useState } from "react";
import { Loader2, Pencil, Trash2, ChefHat, Archive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  calculateRecipeNutritionData,
  calculateCookedNutritionPer100g,
} from "@dvktrack/shared/calculations";
import { RecipeResponse, RecipeStatus } from "@dvktrack/shared/schemas";
import { useRecipes, useToggleRecipeStatus } from "@/app/hooks/useRecipes";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import RecipeUpdateForm from "@/components/forms/RecipeUpdateForm";
import RecipeDelete from "@/components/forms/RecipeDelete";
import { Link } from "@/i18n/routing";

interface RecipesTablesProps {
  searchTerm: string;
  statusFilter?: RecipeStatus | "ALL";
  ingredients: string | null;
}

export default function RecipesTables({
  searchTerm,
  statusFilter,
  ingredients,
}: RecipesTablesProps) {
  const t = useTranslations("recipes");
  const tMeals = useTranslations("meals");
  const tCommon = useTranslations("common");
  const tToast = useTranslations("toast");

  const status = statusFilter && statusFilter !== "ALL" ? statusFilter : undefined;

  const { data, isLoading, isError, refetch } = useRecipes({
    search: searchTerm,
    status,
    ingredients: ingredients || undefined,
  });

  const recipes = data?.recipes || [];
  const { mutate: toggleStatus } = useToggleRecipeStatus();
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const selectedRecipe =
    recipes.find((r: RecipeResponse) => r.id === selectedRecipeId) || null;

  const handleToggleStatus = (recipe: RecipeResponse) => {
    const nextStatus = recipe.status === "RECENT" ? "ARCHIVED" : "RECENT";
    toggleStatus(
      { id: recipe.id, status: nextStatus },
      {
        onSuccess: () => {
          toast.success(
            nextStatus === "ARCHIVED"
              ? tToast("recipeArchived", { name: recipe.name })
              : tToast("recipeRestored", { name: recipe.name })
          );
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">{t("loadingDishes")}</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-destructive">
            {t("errorLoadingDishes")}
          </p>
          <Button onClick={() => refetch()} variant="outline" size="sm">
            {t("tryAgain")}
          </Button>
        </div>
      </div>
    );
  }

  if (recipes.length === 0) {
    return (
      <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <ChefHat className="w-8 h-8" />
          <p className="text-sm">{t("noDishesFound")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
      {recipes.map((recipe: RecipeResponse, idx: number) => {
        const isRecent = recipe.status === "RECENT";
        const totalNutrition = calculateRecipeNutritionData(recipe);
        const totalRawWeight = (recipe.ingredients || []).reduce(
          (sum, i) => sum + Number(i.quantityGrams),
          0
        );
        const cookedWeight = recipe.cookedWeightGrams
          ? Number(recipe.cookedWeightGrams)
          : totalRawWeight;
        const per100g =
          cookedWeight > 0
            ? calculateCookedNutritionPer100g(totalNutrition, cookedWeight)
            : totalNutrition;

        const macrosInline = (
          <>
            {tMeals("proteinAbbr")} {Number(per100g.protein).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fatAbbr")} {Number(per100g.fat).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("carbsAbbr")} {Number(per100g.carbs).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fiberAbbr")} {Number(per100g.fiber || 0).toFixed(0)}
          </>
        );

        return (
          <Fragment key={recipe.id}>
            {idx > 0 && (
              <div className="px-4">
                <Separator className="bg-border/45" />
              </div>
            )}
            <div className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-secondary/40 transition-colors">
              <Link
                href={`/recipes/${recipe.id}`}
                className="min-w-0 flex-1 group">
                <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                  {recipe.name}
                </div>
                <p className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                  <span className="font-semibold text-foreground">
                    {Number(per100g.calories).toFixed(0)} {tMeals("kcal")}
                  </span>
                  <span className="mx-1 text-muted-foreground/30">|</span>
                  {macrosInline}
                </p>
              </Link>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[8px] text-[11px] font-medium shrink-0 ${
                    isRecent
                      ? "bg-accent-container text-primary"
                      : "bg-secondary text-muted-foreground"
                  }`}>
                  {isRecent ? t("statusRecent") : t("statusArchived")}
                </span>

                <div className="flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title={isRecent ? t("toArchiveFull") : t("activateFull")}
                    aria-label={isRecent ? t("toArchiveFull") : t("activateFull")}
                    onClick={() => handleToggleStatus(recipe)}
                    className="text-muted-foreground hover:text-foreground">
                    {isRecent ? (
                      <Archive className="w-3.5 h-3.5" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5 text-primary" />
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={tCommon("edit")}
                    onClick={() => setSelectedRecipeId(recipe.id)}
                    className="text-muted-foreground hover:text-foreground">
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>

                  <RecipeDelete recipe={recipe}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={tCommon("delete")}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive-container">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </RecipeDelete>
                </div>
              </div>
            </div>
          </Fragment>
        );
      })}

      {selectedRecipe && (
        <RecipeUpdateForm
          recipe={selectedRecipe}
          isOpen={Boolean(selectedRecipeId)}
          onOpenChange={(open) => {
            if (!open) setSelectedRecipeId(null);
          }}
        />
      )}
    </div>
  );
}
