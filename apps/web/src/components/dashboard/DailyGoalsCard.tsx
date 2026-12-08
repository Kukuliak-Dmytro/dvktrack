"use client";
import { useState } from "react";
import { useDailyGoals } from "@/app/hooks/useGoals";
import { DailyGoalsModal } from "./DailyGoalsModal";
import { Button } from "@/components/ui/button";
import { Settings, Flame } from "lucide-react";
import { useTranslations } from "next-intl";

interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export function DailyGoalsCard({ totals }: { totals: Totals }) {
  const t = useTranslations("dashboard");
  const tMeals = useTranslations("meals");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: goals } = useDailyGoals();

  const targetCalories = goals?.calories ?? 2200;
  const targetProtein = goals?.protein ?? 150;
  const targetFat = goals?.fat ?? 65;
  const targetCarbs = goals?.carbs ?? 230;
  const targetFiber = goals?.fiber ?? 30;

  const calPercent = Math.min(100, Math.round((totals.calories / targetCalories) * 100));
  const proPercent = Math.min(100, Math.round((totals.protein / targetProtein) * 100));
  const fatPercent = Math.min(100, Math.round((totals.fat / targetFat) * 100));
  const carbPercent = Math.min(100, Math.round((totals.carbs / targetCarbs) * 100));
  const fibPercent = Math.min(100, Math.round((totals.fiber / targetFiber) * 100));

  return (
    <section className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[12px] bg-accent-container text-primary flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-foreground leading-snug">
            {t("dailyProgress")}
          </h2>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 text-xs font-medium rounded-[12px] h-9 px-3 shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          {t("setupGoals")}
        </Button>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
      {/* Main Calories Progress */}
      <div className="space-y-2 p-4 rounded-[12px] bg-secondary/40 border border-border/70">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{t("calories")}</span>
            <span className="text-xs text-muted-foreground">
              ({t("caloriesCount", { calories: totals.calories.toFixed(0), target: targetCalories })})
            </span>
          </div>
          <span className="font-bold text-calories text-base">
            {calPercent}%
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
          <div
            className="bg-calories h-full rounded-full transition-all duration-500"
            style={{ width: `${calPercent}%` }}
          />
        </div>
      </div>

      {/* Macros Grid (Protein, Fat, Carbs, Fiber) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Protein */}
        <div className="p-3 rounded-xl border border-border/80 bg-card space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-foreground">
              {t("protein")}
            </span>
            <span className="text-muted-foreground font-medium">{proPercent}%</span>
          </div>
          <div className="text-lg font-bold text-foreground">
            {totals.protein.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ {targetProtein}{tMeals("grams")}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-protein h-full rounded-full transition-all duration-500"
              style={{ width: `${proPercent}%` }}
            />
          </div>
        </div>

        {/* Fat */}
        <div className="p-3 rounded-xl border border-border/80 bg-card space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-foreground">
              {t("fat")}
            </span>
            <span className="text-muted-foreground font-medium">{fatPercent}%</span>
          </div>
          <div className="text-lg font-bold text-foreground">
            {totals.fat.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ {targetFat}{tMeals("grams")}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-muted-foreground/60 h-full rounded-full transition-all duration-500"
              style={{ width: `${fatPercent}%` }}
            />
          </div>
        </div>

        {/* Carbs */}
        <div className="p-3 rounded-xl border border-border/80 bg-card space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-foreground">
              {t("carbs")}
            </span>
            <span className="text-muted-foreground font-medium">{carbPercent}%</span>
          </div>
          <div className="text-lg font-bold text-foreground">
            {totals.carbs.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ {targetCarbs}{tMeals("grams")}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-muted-foreground/60 h-full rounded-full transition-all duration-500"
              style={{ width: `${carbPercent}%` }}
            />
          </div>
        </div>

        {/* Fiber */}
        <div className="p-3 rounded-xl border border-border/80 bg-card space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-foreground">
              {t("fiber")}
            </span>
            <span className="text-muted-foreground font-medium">{fibPercent}%</span>
          </div>
          <div className="text-lg font-bold text-foreground">
            {totals.fiber.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ {targetFiber}{tMeals("grams")}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-muted-foreground/40 h-full rounded-full transition-all duration-500"
              style={{ width: `${fibPercent}%` }}
            />
          </div>
        </div>
      </div>

      <DailyGoalsModal isOpen={isModalOpen} onOpenChange={setIsModalOpen} />
      </div>
    </section>
  );
}
