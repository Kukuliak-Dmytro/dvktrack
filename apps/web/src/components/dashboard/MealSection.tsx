"use client";
import { Fragment, useState } from "react";
import { MealType, FoodLogEntryResponse } from "@dvktrack/shared/schemas";
import { useDeleteFoodLogEntry } from "@/app/hooks/useFoodLog";
import { AddFoodModal } from "./AddFoodModal";
import { EditFoodModal } from "./EditFoodModal";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
      <div className="flex items-center justify-between gap-3 pl-4 pr-3 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0 ${
              entries.length > 0
                ? "bg-accent-container text-primary"
                : "bg-secondary text-muted-foreground"
            }`}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight text-foreground leading-snug">
              {title}
            </h3>
            {entries.length === 0 ? (
              <p className="text-[11px] text-muted-foreground/70">
                {tMeals("emptyMeal")}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground/70 tabular-nums">
                {tMeals("proteinAbbr")} {Math.round(subtotal.protein)}
                <span className="mx-1 text-muted-foreground/30">|</span>
                {tMeals("fatAbbr")} {Math.round(subtotal.fat)}
                <span className="mx-1 text-muted-foreground/30">|</span>
                {tMeals("carbsAbbr")} {Math.round(subtotal.carbs)}
                <span className="mx-1 text-muted-foreground/30">|</span>
                {tMeals("fiberAbbr")} {Math.round(subtotal.fiber)}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {entries.length > 0 && (
            <span className="text-xs font-semibold text-primary tabular-nums">
              {Math.round(subtotal.calories)} {tMeals("kcal")}
            </span>
          )}
          <Button
            size="icon"
            variant="outline"
            onClick={() => setIsAddOpen(true)}
            aria-label={`${tMeals("addFood")} ${title}`}
            className="h-8 w-8 rounded-[10px]"
          >
            <PlusIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Items list */}
      {entries.length > 0 && (
        <>
          <div className="px-4">
            <Separator className="bg-border/60" />
          </div>
          <div>
            {entries.map((item, idx) => (
              <Fragment key={item.id}>
                {idx > 0 && (
                  <div className="px-4">
                    <Separator className="bg-border/45" />
                  </div>
                )}
                <div className="pl-4 pr-1.5 py-2 flex items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-foreground truncate">
                        {item.name}
                      </span>
                      <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                        {Number(item.calories).toFixed(0)} {tMeals("kcal")}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground/70 tabular-nums">
                      {tMeals("proteinAbbr")} {Number(item.protein).toFixed(0)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fatAbbr")} {Number(item.fat).toFixed(0)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("carbsAbbr")} {Number(item.carbs).toFixed(0)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fiberAbbr")} {Number(item.fiber || 0).toFixed(0)}
                    </p>
                  </div>

                  <div className="flex items-center shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditingEntry(item)}
                      aria-label={tMeals("editEntry")}
                      className="h-8 w-8 text-muted-foreground/70 hover:text-foreground hover:bg-secondary rounded-[10px]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteEntry(item.id)}
                      aria-label={tMeals("deleteEntry")}
                      className="h-8 w-8 text-muted-foreground/70 hover:text-destructive hover:bg-destructive-container rounded-[10px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Fragment>
            ))}
          </div>
        </>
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
