"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PlusIcon, Search } from "lucide-react";
import { useDebouncedCallback } from "use-debounce";
import { useTranslations } from "next-intl";
import { RecipeStatus } from "@dvktrack/shared/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RecipeCreateForm } from "@/components/forms/RecipeCreateForm";
import { useRecipes } from "@/app/hooks/useRecipes";
import RecipesTables from "@/components/recipes/RecipesTables";

export default function RecipesPageClient() {
  const t = useTranslations("recipes");
  const tFilters = useTranslations("filters");
  const searchParams = useSearchParams();
  const ingredientsParam = searchParams.get("ingredients");

  const [inputValue, setInputValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusTab, setStatusTab] = useState<RecipeStatus | "ALL">("RECENT");

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchTerm(value.trim());
  }, 250);

  const { data: recentData } = useRecipes({ status: "RECENT" });
  const { data: archiveData } = useRecipes({ status: "ARCHIVED" });

  const recentCount = recentData?.totalRecipes ?? 0;
  const archiveCount = archiveData?.totalRecipes ?? 0;

  const statusTabs: Array<{
    value: RecipeStatus | "ALL";
    label: string;
    count: number;
  }> = [
    { value: "RECENT", label: t("tabRecent"), count: recentCount },
    { value: "ARCHIVED", label: t("tabArchived"), count: archiveCount },
    { value: "ALL", label: t("tabAll"), count: recentCount + archiveCount },
  ];

  return (
    <div className="w-full py-6 flex flex-col gap-5 max-w-5xl mx-auto px-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("pageTitle")}
        </h1>
        <RecipeCreateForm>
          <Button>
            <PlusIcon className="w-4 h-4" />
            {t("createDish")}
          </Button>
        </RecipeCreateForm>
      </div>

      {/* Controls: Segmented Status Filter + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex items-center gap-1 p-1 rounded-[14px] bg-secondary/70 border border-border/70 self-start">
          {statusTabs.map((tab) => {
            const isActive = statusTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusTab(tab.value)}
                className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[10px] text-xs font-semibold border transition-all cursor-pointer ${
                  isActive
                    ? "bg-background text-primary border-border/80 shadow-sm"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/50"
                }`}>
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? "text-primary/80" : "text-muted-foreground/70"
                  }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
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
      </div>

      <RecipesTables
        searchTerm={searchTerm}
        statusFilter={statusTab}
        ingredients={ingredientsParam}
      />
    </div>
  );
}
