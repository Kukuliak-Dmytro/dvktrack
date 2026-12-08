"use client";
import { useState } from "react";
import type { MealType, FoodLogEntryResponse } from "@dvktrack/shared/schemas";
import { useFoodLog, useDeleteFoodLogEntry } from "@/app/hooks/useFoodLog";
import { DailyGoalsCard } from "./DailyGoalsCard";
import { MealSection } from "./MealSection";
import { AddFoodModal } from "./AddFoodModal";
import { EditFoodModal } from "./EditFoodModal";
import { NutrientProgressCalendar } from "./NutrientProgressCalendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Coffee,
  Sun,
  Apple,
  Moon,
  Cookie,
  PlusIcon,
  Pencil,
  Trash2,
} from "lucide-react";
import { format, addDays, subDays, isToday } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";

interface DailyFoodDiaryProps {
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
}

export function DailyFoodDiary({
  selectedDate: controlledDate,
  onSelectDate: setControlledDate,
}: DailyFoodDiaryProps = {}) {
  const locale = useLocale();
  const tDashboard = useTranslations("dashboard");
  const tMeals = useTranslations("meals");
  const dateLocale = locale === "en" ? enUS : uk;

  const [internalDate, setInternalDate] = useState<Date>(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<"ALL" | MealType>("ALL");
  const [addModalMeal, setAddModalMeal] = useState<{
    mealType: MealType;
    title: string;
  } | null>(null);
  const [editingEntry, setEditingEntry] = useState<FoodLogEntryResponse | null>(
    null
  );

  const { mutate: deleteEntry } = useDeleteFoodLogEntry();

  const selectedDate = controlledDate ?? internalDate;
  const setSelectedDate = (val: Date | ((prev: Date) => Date)) => {
    const nextDate = typeof val === "function" ? val(selectedDate) : val;
    if (setControlledDate) {
      setControlledDate(nextDate);
    } else {
      setInternalDate(nextDate);
    }
  };
  const dateStr = format(selectedDate, "yyyy-MM-dd");

  const { data: foodLogData } = useFoodLog(dateStr);

  const totals = foodLogData?.totals || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
  };

  const entries = foodLogData?.entries || [];

  const mealsConfig = [
    {
      mealType: "BREAKFAST" as MealType,
      title: tMeals("breakfast"),
      icon: <Coffee className="w-4 h-4" />,
      entries: entries.filter((e) => e.mealType === "BREAKFAST"),
    },
    {
      mealType: "SNACK_1" as MealType,
      title: tMeals("snack1"),
      icon: <Apple className="w-4 h-4" />,
      entries: entries.filter((e) => e.mealType === "SNACK_1"),
    },
    {
      mealType: "LUNCH" as MealType,
      title: tMeals("lunch"),
      icon: <Sun className="w-4 h-4" />,
      entries: entries.filter((e) => e.mealType === "LUNCH"),
    },
    {
      mealType: "SNACK_2" as MealType,
      title: tMeals("snack2"),
      icon: <Cookie className="w-4 h-4" />,
      entries: entries.filter((e) => e.mealType === "SNACK_2"),
    },
    {
      mealType: "DINNER" as MealType,
      title: tMeals("dinner"),
      icon: <Moon className="w-4 h-4" />,
      entries: entries.filter((e) => e.mealType === "DINNER"),
    },
  ].map((meal) => {
    const subtotal = meal.entries.reduce(
      (acc, item) => ({
        calories: Math.round((acc.calories + Number(item.calories)) * 10) / 10,
        protein: Math.round((acc.protein + Number(item.protein)) * 10) / 10,
        fat: Math.round((acc.fat + Number(item.fat)) * 10) / 10,
        carbs: Math.round((acc.carbs + Number(item.carbs)) * 10) / 10,
        fiber: Math.round((acc.fiber + Number(item.fiber || 0)) * 10) / 10,
      }),
      { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
    );
    return { ...meal, subtotal };
  });

  const handlePrevDay = () => setSelectedDate((prev) => subDays(prev, 1));
  const handleNextDay = () => setSelectedDate((prev) => addDays(prev, 1));
  const handleToday = () => setSelectedDate(new Date());

  const formattedDateTitle = isToday(selectedDate)
    ? `${tDashboard("today")}, ${format(selectedDate, "d MMMM yyyy", { locale: dateLocale })}`
    : format(selectedDate, "EEEE, d MMMM yyyy", { locale: dateLocale });

  const isAllSelected = selectedMeal === "ALL";
  const activeMeal =
    mealsConfig.find((m) => m.mealType === selectedMeal) ?? mealsConfig[0];
  const totalKcal = Math.max(1, totals.calories);
  const loggedMeals = mealsConfig.filter((m) => m.entries.length > 0);

  const renderEntryRow = (item: FoodLogEntryResponse) => (
    <div
      key={item.id}
      className="group flex items-center justify-between gap-3 py-2 px-3 rounded-[10px] hover:bg-secondary/50 transition-colors"
    >
      <div className="min-w-0 flex-1 flex items-center gap-2">
        <span className="text-sm font-medium text-foreground truncate">
          {item.name}
        </span>
        {item.weightGrams && (
          <span className="text-[11px] px-1.5 py-0.5 rounded-[7px] bg-secondary text-muted-foreground tabular-nums shrink-0">
            {Number(item.weightGrams)} {tMeals("grams")}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">
            {Number(item.calories).toFixed(0)} {tMeals("kcal")}
          </span>
          <span className="hidden lg:inline">
            {tMeals("proteinAbbr")} {Number(item.protein).toFixed(0)}
          </span>
          <span className="hidden lg:inline">
            {tMeals("fatAbbr")} {Number(item.fat).toFixed(0)}
          </span>
          <span className="hidden lg:inline">
            {tMeals("carbsAbbr")} {Number(item.carbs).toFixed(0)}
          </span>
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditingEntry(item)}
            aria-label={tMeals("editEntry")}
            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-[8px]"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => deleteEntry(item.id)}
            aria-label={tMeals("deleteEntry")}
            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive-container rounded-[8px]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Date Navigation Bar */}
      <div className="flex items-center justify-start px-4 sm:px-5 py-3.5 rounded-[16px] bg-card border border-border/80 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="icon"
            onClick={handlePrevDay}
            className="h-9 w-9 rounded-[12px]"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[12px] bg-secondary/60 border border-border/80 font-semibold text-sm text-foreground transition-colors cursor-pointer hover:border-border-active hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Calendar className="w-4 h-4 text-primary shrink-0" />
                <span className="capitalize">{formattedDateTitle}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={8}
              className="w-auto p-0 rounded-[16px] border border-border/80 bg-background shadow-lg"
            >
              <NutrientProgressCalendar
                compact
                selectedDate={selectedDate}
                onSelectDate={(date) => {
                  setSelectedDate(date);
                  setIsCalendarOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>

          <Button
            variant="outline"
            size="icon"
            onClick={handleNextDay}
            className="h-9 w-9 rounded-[12px]"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          {!isToday(selectedDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToday}
              className="text-xs h-9 px-3 rounded-[12px]"
            >
              {tDashboard("today")}
            </Button>
          )}
        </div>
      </div>

      {/* Daily Nutrition & Goals Progress Bar */}
      <DailyGoalsCard totals={totals} />

      {/* Mobile: chronological vertical stack */}
      <div className="md:hidden space-y-3">
        {mealsConfig.map((meal) => (
          <MealSection
            key={meal.mealType}
            mealType={meal.mealType}
            title={meal.title}
            icon={meal.icon}
            date={dateStr}
            entries={meal.entries}
          />
        ))}
      </div>

      {/* Desktop: Master-Detail Daily Meals */}
      <section className="hidden md:grid md:grid-cols-[260px_minmax(0,1fr)] rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden min-h-[340px]">
        {/* Left Master Rail */}
        <div className="border-r border-border/70 bg-secondary/25 p-2.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setSelectedMeal("ALL")}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[12px] text-left transition-all cursor-pointer border mb-1 ${
              isAllSelected
                ? "bg-background border-border/80 shadow-sm"
                : "border-transparent hover:bg-background/50"
            }`}
          >
            <span
              className={`text-sm ${
                isAllSelected
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground"
              }`}
            >
              {tMeals("all")}
            </span>
            <span
              className={`text-xs tabular-nums ${
                totals.calories > 0
                  ? isAllSelected
                    ? "font-semibold text-primary"
                    : "font-medium text-foreground"
                  : "text-muted-foreground/60"
              }`}
            >
              {totals.calories > 0
                ? `${Math.round(totals.calories)} ${tMeals("kcal")}`
                : "—"}
            </span>
          </button>

          <div className="h-px bg-border/60 mx-1 mb-1" />

          {mealsConfig.map((meal) => {
            const isSelected = !isAllSelected && meal.mealType === activeMeal.mealType;
            const mealHasItems = meal.entries.length > 0;
            const sharePct = mealHasItems
              ? Math.min(100, Math.round((meal.subtotal.calories / totalKcal) * 100))
              : 0;

            return (
              <div
                key={meal.mealType}
                className={`group relative rounded-[12px] transition-all border ${
                  isSelected
                    ? "bg-background border-border/80 shadow-sm"
                    : "border-transparent hover:bg-background/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedMeal(meal.mealType)}
                  className="w-full px-3 py-2.5 text-left cursor-pointer flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0 ${
                          isSelected || mealHasItems
                            ? "bg-accent-container text-primary"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {meal.icon}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          isSelected
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        {meal.title}
                      </span>
                    </div>

                    <span
                      className={`text-xs tabular-nums shrink-0 transition-opacity group-hover:opacity-0 ${
                        mealHasItems
                          ? isSelected
                            ? "font-semibold text-primary"
                            : "font-medium text-foreground"
                          : "text-muted-foreground/60"
                      }`}
                    >
                      {mealHasItems ? Math.round(meal.subtotal.calories) : "—"}
                    </span>
                  </div>

                  {mealHasItems && (
                    <div className="w-full h-1 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary/70 transition-all duration-300"
                        style={{ width: `${sharePct}%` }}
                      />
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAddModalMeal({
                      mealType: meal.mealType,
                      title: meal.title,
                    });
                  }}
                  aria-label={`${tMeals("addFood")} ${meal.title}`}
                  className="absolute right-2 top-2.5 h-7 w-7 rounded-[8px] flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-accent-container opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Right Detail Pane */}
        <div className="flex flex-col min-w-0">
          {isAllSelected ? (
            loggedMeals.length > 0 ? (
              <div className="divide-y divide-border/60">
                {loggedMeals.map((meal) => (
                  <div key={meal.mealType} className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-2 px-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {meal.title}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {Math.round(meal.subtotal.calories)} {tMeals("kcal")}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAddModalMeal({
                            mealType: meal.mealType,
                            title: meal.title,
                          })
                        }
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[8px] text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                        <span>{tMeals("addFood")}</span>
                      </button>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {meal.entries.map(renderEntryRow)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-6">
                <p className="text-sm text-muted-foreground">
                  {tMeals("emptyMeal")}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {mealsConfig.map((meal) => (
                    <Button
                      key={meal.mealType}
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setAddModalMeal({
                          mealType: meal.mealType,
                          title: meal.title,
                        })
                      }
                      className="h-8 px-2.5 rounded-[10px] text-xs font-medium gap-1.5"
                    >
                      <PlusIcon className="w-3 h-3" />
                      {meal.title}
                    </Button>
                  ))}
                </div>
              </div>
            )
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border/70">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold tracking-tight text-foreground leading-snug">
                    {activeMeal.title}
                  </h3>
                  {activeMeal.entries.length > 0 ? (
                    <p className="text-xs text-muted-foreground tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-foreground">
                        {activeMeal.subtotal.calories} {tMeals("kcal")}
                      </span>
                      <span>&bull;</span>
                      <span>
                        {tMeals("proteinAbbr")}: {activeMeal.subtotal.protein}
                        {tMeals("grams")}
                      </span>
                      <span>&bull;</span>
                      <span>
                        {tMeals("fatAbbr")}: {activeMeal.subtotal.fat}
                        {tMeals("grams")}
                      </span>
                      <span>&bull;</span>
                      <span>
                        {tMeals("carbsAbbr")}: {activeMeal.subtotal.carbs}
                        {tMeals("grams")}
                      </span>
                      <span>&bull;</span>
                      <span>
                        {tMeals("fiberAbbr")}: {activeMeal.subtotal.fiber}
                        {tMeals("grams")}
                      </span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {tMeals("emptyMeal")}
                    </p>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setAddModalMeal({
                      mealType: activeMeal.mealType,
                      title: activeMeal.title,
                    })
                  }
                  className="flex items-center gap-1.5 text-xs font-medium rounded-[12px] h-9 px-3 shrink-0"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  {tMeals("addFood")}
                </Button>
              </div>

              <div className="flex-1 p-3">
                {activeMeal.entries.length > 0 ? (
                  <div className="flex flex-col gap-0.5">
                    {activeMeal.entries.map(renderEntryRow)}
                  </div>
                ) : (
                  <div className="h-full min-h-[180px] flex flex-col items-center justify-center gap-3 text-center px-4">
                    <p className="text-sm text-muted-foreground">
                      {tMeals("emptyMeal")}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setAddModalMeal({
                          mealType: activeMeal.mealType,
                          title: activeMeal.title,
                        })
                      }
                      className="h-9 px-3.5 rounded-[12px] text-xs font-medium gap-1.5"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      {tMeals("addFood")}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {addModalMeal && (
        <AddFoodModal
          isOpen={Boolean(addModalMeal)}
          onOpenChange={(open) => !open && setAddModalMeal(null)}
          date={dateStr}
          mealType={addModalMeal.mealType}
          mealTitle={addModalMeal.title}
        />
      )}

      <EditFoodModal
        isOpen={Boolean(editingEntry)}
        onOpenChange={(open) => !open && setEditingEntry(null)}
        entry={editingEntry}
      />
    </div>
  );
}
