"use client";

import { Fragment, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowLeft,
  Loader2,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  calculateCookedNutritionPer100g,
  calculateRecipeNutritionData,
} from "@dvktrack/shared/calculations";
import { RecipeResponse } from "@dvktrack/shared/schemas";
import { useRecipe, useToggleRecipeStatus } from "@/app/hooks/useRecipes";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import RecipeUpdateForm from "@/components/forms/RecipeUpdateForm";
import { Link } from "@/i18n/routing";

interface RecipePageClientProps {
  recipeId: string;
}

export default function RecipePageClient({ recipeId }: RecipePageClientProps) {
  const t = useTranslations("recipes");
  const tMeals = useTranslations("meals");
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const { data: recipe, isLoading, isError } = useRecipe(recipeId);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const queryClient = useQueryClient();
  const { mutate: toggleStatus, isPending: isTogglingStatus } =
    useToggleRecipeStatus();

  const handleEditSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["recipe", recipeId] });
    queryClient.invalidateQueries({ queryKey: ["recipes"] });
    setIsEditOpen(false);
  };

  const handleToggleArchive = () => {
    if (!recipe) return;
    const newStatus = recipe.status === "RECENT" ? "ARCHIVED" : "RECENT";
    toggleStatus(
      { id: recipe.id, status: newStatus },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["recipe", recipeId] });
          queryClient.invalidateQueries({ queryKey: ["recipes"] });
          toast.success(
            newStatus === "ARCHIVED"
              ? tToast("recipeArchived", { name: recipe.name })
              : tToast("recipeRestored", { name: recipe.name })
          );
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="w-full py-6 max-w-4xl mx-auto px-4">
        <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !recipe) {
    return (
      <div className="w-full py-6 max-w-4xl mx-auto px-4">
        <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
          <div className="text-center flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-destructive">
              {t("errorLoading")}
            </p>
            <Link href="/recipes">
              <Button variant="mutedLink">
                <ArrowLeft className="w-4 h-4" />
                {t("backToRecipes")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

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

  const isRecent = recipe.status === "RECENT";

  return (
    <div className="w-full py-6 flex flex-col gap-5 max-w-4xl mx-auto px-4">
      {/* Top bar: Back + Actions */}
      <div className="flex items-center justify-between gap-3">
        <Link href="/recipes">
          <Button variant="mutedLink">
            <ArrowLeft className="w-4 h-4" />
            {t("backToDishesList")}
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleToggleArchive}
            disabled={isTogglingStatus}
            variant="outline"
            size="sm">
            {isRecent ? (
              <>
                <Archive className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t("toArchiveFull")}</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5 text-primary" />
                <span className="hidden sm:inline">{t("activateFull")}</span>
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}>
            <Pencil className="w-3.5 h-3.5" />
            <span>{tCommon("edit")}</span>
          </Button>
        </div>
      </div>

      {/* Title & Description */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {recipe.name}
        </h1>
        {recipe.description && (
          <p className="text-sm text-muted-foreground">{recipe.description}</p>
        )}
      </div>

      {/* Per 100g Nutrition Card */}
      <section className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground">
            {t("nutritionPer100gCooked")}
          </span>
          <span className="text-[11px] text-muted-foreground/70 tabular-nums">
            {t("rawWeightOfIngredients")}: {totalRawWeight} {tMeals("grams")}
            {recipe.cookedWeightGrams ? (
              <>
                <span className="mx-1.5 text-muted-foreground/30">|</span>
                {t("cookedWeight")}: {recipe.cookedWeightGrams} {tMeals("grams")}
              </>
            ) : null}
          </span>
        </div>

        <div className="px-4">
          <Separator className="bg-border/50" />
        </div>

        {/* Desktop: 5-column strip with inset vertical Separators */}
        <div className="hidden sm:flex items-stretch">
          <div className="flex-1 px-4 py-3.5">
            <div className="text-[11px] text-muted-foreground">
              {t("calories")}
            </div>
            <div className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-bold text-primary">
                {Number(per100g.calories).toFixed(0)}
              </span>
              <span className="text-xs text-muted-foreground">
                {tMeals("kcal")}
              </span>
            </div>
          </div>

          {[
            { label: t("protein"), value: per100g.protein },
            { label: t("fat"), value: per100g.fat },
            { label: t("carbs"), value: per100g.carbs },
            { label: t("fiber"), value: per100g.fiber },
          ].map((macro) => (
            <Fragment key={macro.label}>
              <div className="py-3">
                <Separator orientation="vertical" className="bg-border/45" />
              </div>
              <div className="flex-1 px-4 py-3.5 min-w-0">
                <div className="text-[11px] text-muted-foreground truncate">
                  {macro.label}
                </div>
                <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                  <span className="text-lg font-semibold text-foreground">
                    {Number(macro.value).toFixed(1)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {tMeals("grams")}
                  </span>
                </div>
              </div>
            </Fragment>
          ))}
        </div>

        {/* Mobile: Calories + 2x2 macros with inset Separators */}
        <div className="sm:hidden flex flex-col">
          <div className="px-4 py-3">
            <div className="text-[11px] text-muted-foreground">
              {t("calories")}
            </div>
            <div className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-bold text-primary">
                {Number(per100g.calories).toFixed(0)}
              </span>
              <span className="text-xs text-muted-foreground">
                {tMeals("kcal")}
              </span>
            </div>
          </div>

          <div className="px-4">
            <Separator className="bg-border/45" />
          </div>

          <div className="flex items-stretch">
            <div className="flex-1 px-4 py-3">
              <div className="text-[11px] text-muted-foreground">
                {t("protein")}
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  {Number(per100g.protein).toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tMeals("grams")}
                </span>
              </div>
            </div>
            <div className="py-2.5">
              <Separator orientation="vertical" className="bg-border/45" />
            </div>
            <div className="flex-1 px-4 py-3">
              <div className="text-[11px] text-muted-foreground">
                {t("fat")}
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  {Number(per100g.fat).toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tMeals("grams")}
                </span>
              </div>
            </div>
          </div>

          <div className="px-4">
            <Separator className="bg-border/45" />
          </div>

          <div className="flex items-stretch">
            <div className="flex-1 px-4 py-3">
              <div className="text-[11px] text-muted-foreground">
                {t("carbs")}
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  {Number(per100g.carbs).toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tMeals("grams")}
                </span>
              </div>
            </div>
            <div className="py-2.5">
              <Separator orientation="vertical" className="bg-border/45" />
            </div>
            <div className="flex-1 px-4 py-3">
              <div className="text-[11px] text-muted-foreground">
                {t("fiber")}
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  {Number(per100g.fiber).toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tMeals("grams")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ingredients List */}
      <section className="flex flex-col gap-2.5">
        <h2 className="text-base font-semibold text-foreground">
          {t("ingredientsInDish")}
        </h2>
        <div className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
          {recipe.ingredients?.map((item, idx) => (
            <Fragment key={item.id}>
              {idx > 0 && (
                <div className="px-4">
                  <Separator className="bg-border/45" />
                </div>
              )}
              <div className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground truncate">
                    {item.ingredient.name}
                  </div>
                  <p className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                    <span className="font-semibold text-foreground">
                      {Number(item.ingredient.caloriesPer100g).toFixed(0)}{" "}
                      {tMeals("kcal")}
                    </span>
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("proteinAbbr")}{" "}
                    {Number(item.ingredient.proteinPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("fatAbbr")}{" "}
                    {Number(item.ingredient.fatPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("carbsAbbr")}{" "}
                    {Number(item.ingredient.carbsPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("fiberAbbr")}{" "}
                    {Number(item.ingredient.fiberPer100g || 0).toFixed(0)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary tabular-nums shrink-0">
                  {Number(item.quantityGrams)} {tMeals("grams")}
                </span>
              </div>
            </Fragment>
          ))}
        </div>
      </section>

      {/* Cooking Instructions */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            {t("instructions")}
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}>
            <Pencil className="w-3.5 h-3.5" />
            <span>{tCommon("edit")}</span>
          </Button>
        </div>
        <div className="rounded-[16px] border border-border/80 bg-card shadow-sm p-4">
          {recipe.instructions ? (
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
              {recipe.instructions}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("noInstructions")}
            </p>
          )}
        </div>
      </section>

      {/* Edit Modal */}
      <RecipeUpdateForm
        recipe={recipe as RecipeResponse}
        isOpen={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccessDetailsCard={handleEditSuccess}
      />
    </div>
  );
}
