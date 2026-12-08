"use client";
import { useState } from "react";
import { MealType, FoodLogEntryResponse } from "@dvktrack/shared/schemas";
import { useDeleteFoodLogEntry } from "@/app/hooks/useFoodLog";
import { AddFoodModal } from "./AddFoodModal";
import { EditFoodModal } from "./EditFoodModal";
import { Button } from "@/components/ui/button";
import { PlusIcon, Trash2, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";

interface MealSectionProps {
  mealType: MealType;
  title: string;
  icon: React.ReactNode;
  date: string;
  entries: FoodLogEntryResponse[];
}

export function MealSection({
  mealType,
  title,
  icon,
  date,
  entries,
}: MealSectionProps) {
  const tMeals = useTranslations("meals");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FoodLogEntryResponse | null>(null);
  const { mutate: deleteEntry } = useDeleteFoodLogEntry();

  const subtotal = entries.reduce(
    (acc, item) => ({
      calories: Math.round((acc.calories + Number(item.calories)) * 10) / 10,
      protein: Math.round((acc.protein + Number(item.protein)) * 10) / 10,
      fat: Math.round((acc.fat + Number(item.fat)) * 10) / 10,
      carbs: Math.round((acc.carbs + Number(item.carbs)) * 10) / 10,
      fiber: Math.round((acc.fiber + Number(item.fiber || 0)) * 10) / 10,
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
  );

  return (
    <section className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[12px] bg-secondary text-muted-foreground flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight text-foreground leading-snug">
              {title}
            </h3>
            {entries.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {tMeals("emptyMeal")}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="font-semibold text-foreground">
                  {subtotal.calories} {tMeals("kcal")}
                </span>
                <span>&bull;</span>
                <span>
                  {tMeals("proteinAbbr")}:{" "}
                  <strong className="font-medium text-foreground">
                    {subtotal.protein}
                    {tMeals("grams")}
                  </strong>
                </span>
                <span>&bull;</span>
                <span>
                  {tMeals("fatAbbr")}:{" "}
                  <strong className="font-medium text-foreground">
                    {subtotal.fat}
                    {tMeals("grams")}
                  </strong>
                </span>
                <span>&bull;</span>
                <span>
                  {tMeals("carbsAbbr")}:{" "}
                  <strong className="font-medium text-foreground">
                    {subtotal.carbs}
                    {tMeals("grams")}
                  </strong>
                </span>
                <span>&bull;</span>
                <span>
                  {tMeals("fiberAbbr")}:{" "}
                  <strong className="font-medium text-foreground">
                    {subtotal.fiber}
                    {tMeals("grams")}
                  </strong>
                </span>
              </p>
            )}
          </div>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-1.5 text-xs font-medium rounded-[12px] h-9 px-3 shrink-0"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          {tMeals("addFood")}
        </Button>
      </div>

      {/* Items list */}
      {entries.length > 0 && (
        <div className="border-t border-border/70 divide-y divide-border/60 bg-background/40">
          {entries.map((item) => (
            <div
              key={item.id}
              className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-secondary/40 transition-colors"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-foreground truncate">
                    {item.name}
                  </span>
                  {item.weightGrams && (
                    <span className="text-[11px] px-2 py-0.5 rounded-[8px] bg-secondary font-medium text-muted-foreground tabular-nums shrink-0">
                      {Number(item.weightGrams)} {tMeals("grams")}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                  <span className="font-semibold text-foreground">
                    {Number(item.calories).toFixed(0)} {tMeals("kcal")}
                  </span>
                  <span>
                    {tMeals("proteinAbbr")}: {Number(item.protein).toFixed(1)}
                    {tMeals("grams")}
                  </span>
                  <span>
                    {tMeals("fatAbbr")}: {Number(item.fat).toFixed(1)}
                    {tMeals("grams")}
                  </span>
                  <span>
                    {tMeals("carbsAbbr")}: {Number(item.carbs).toFixed(1)}
                    {tMeals("grams")}
                  </span>
                  <span>
                    {tMeals("fiberAbbr")}: {Number(item.fiber || 0).toFixed(1)}
                    {tMeals("grams")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEditingEntry(item)}
                  aria-label={tMeals("editEntry")}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-[10px]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteEntry(item.id)}
                  aria-label={tMeals("deleteEntry")}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive-container rounded-[10px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddFoodModal
        isOpen={isAddOpen}
        onOpenChange={setIsAddOpen}
        date={date}
        mealType={mealType}
        mealTitle={title}
      />

      <EditFoodModal
        isOpen={Boolean(editingEntry)}
        onOpenChange={(open) => !open && setEditingEntry(null)}
        entry={editingEntry}
      />
    </section>
  );
}
