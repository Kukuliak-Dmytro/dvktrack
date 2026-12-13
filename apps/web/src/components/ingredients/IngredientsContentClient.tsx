"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChefHat, Loader2, Pencil, PlusIcon, Search, Trash2 } from "lucide-react";
import { useDebouncedCallback } from "use-debounce";
import { useTranslations } from "next-intl";
import { IngredientResponse } from "@dvktrack/shared/schemas";
import { useIngredients } from "@/app/hooks/useIngredients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { IngredientCreateForm } from "@/components/forms/IngredientCreateForm";
import { IngredientUpdateForm } from "@/components/forms/IngredientUpdateForm";
import IngredientDelete from "@/components/forms/IngredientDelete";

export default function IngredientsContentClient() {
  const t = useTranslations("ingredients");
  const tMeals = useTranslations("meals");
  const tFilters = useTranslations("filters");
  const tCommon = useTranslations("common");
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("query") || "";
  const [inputValue, setInputValue] = useState(initialQuery);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] =
    useState<IngredientResponse | null>(null);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchTerm(value.trim());
  }, 250);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useIngredients({
    search: searchTerm,
  });

  const ingredients = data?.pages.flatMap((page) => page.data) || [];
  const observerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );
    const currentObserver = observerRef.current;
    if (currentObserver) {
      observer.observe(currentObserver);
    }

    return () => {
      if (currentObserver) {
        observer.unobserve(currentObserver);
      }
    };
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return (
    <div className="w-full flex flex-col gap-5">
      {/* Single-Row Header: Title + Search + Add Icon Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground truncate">
          {t("pageTitle")}
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                debouncedSearch(e.target.value);
              }}
              placeholder={tFilters("searchByName")}
              className="pl-9"
            />
          </div>

          <IngredientCreateForm>
            <Button
              size="icon"
              aria-label={t("addIngredient")}
              title={t("addIngredient")}>
              <PlusIcon className="w-4 h-4" />
            </Button>
          </IngredientCreateForm>
        </div>
      </div>

      {/* Ingredients List */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {t("loadingIngredients")}
            </p>
          </div>
        </div>
      ) : isError ? (
        <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-destructive">
              {t("errorLoadingIngredients")}
            </p>
            <Button onClick={() => refetch()} variant="outline" size="sm">
              {tCommon("retry")}
            </Button>
          </div>
        </div>
      ) : ingredients.length === 0 ? (
        <div className="flex justify-center items-center h-64 rounded-[16px] border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ChefHat className="w-8 h-8" />
            <p className="text-sm">{t("noIngredientsPrompt")}</p>
          </div>
        </div>
      ) : (
        <div className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
          {ingredients.map((ingredient: IngredientResponse, idx: number) => (
            <Fragment key={ingredient.id}>
              {idx > 0 && (
                <div className="px-4">
                  <Separator className="bg-border/45" />
                </div>
              )}
              <div className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-secondary/40 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground truncate">
                    {ingredient.name}
                  </div>
                  <p className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                    <span className="font-semibold text-foreground">
                      {Number(ingredient.caloriesPer100g).toFixed(0)}{" "}
                      {tMeals("kcal")}
                    </span>
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("proteinAbbr")}{" "}
                    {Number(ingredient.proteinPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("fatAbbr")}{" "}
                    {Number(ingredient.fatPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("carbsAbbr")}{" "}
                    {Number(ingredient.carbsPer100g).toFixed(0)}
                    <span className="mx-1 text-muted-foreground/30">|</span>
                    {tMeals("fiberAbbr")}{" "}
                    {Number(ingredient.fiberPer100g || 0).toFixed(0)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {ingredient.category && (
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-[8px] text-[11px] font-medium bg-secondary text-muted-foreground shrink-0">
                      {ingredient.category}
                    </span>
                  )}

                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={tCommon("edit")}
                      onClick={() => {
                        setSelectedIngredient(ingredient);
                        setIsOpen(true);
                      }}
                      className="text-muted-foreground hover:text-foreground">
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <IngredientDelete ingredient={ingredient}>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={tCommon("delete")}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive-container">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </IngredientDelete>
                  </div>
                </div>
              </div>
            </Fragment>
          ))}

          <div ref={observerRef} className="h-1" />

          {isFetchingNextPage && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>{t("loadingMoreIngredients")}</span>
            </div>
          )}
        </div>
      )}

      {selectedIngredient && (
        <IngredientUpdateForm
          key={selectedIngredient.id}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          ingredient={selectedIngredient}
        />
      )}
    </div>
  );
}

