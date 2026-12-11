"use client";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { MealType, FoodLogEntryResponse } from "@dvktrack/shared/schemas";
import { useFoodLog, useDeleteFoodLogEntry } from "@/app/hooks/useFoodLog";
import { DailyGoalsCard } from "./DailyGoalsCard";
import { MealSection } from "./MealSection";
import { AddFoodModal } from "./AddFoodModal";
import { EditFoodModal } from "./EditFoodModal";
import { NutrientProgressCalendar } from "./NutrientProgressCalendar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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

const MEAL_ORDER: Array<"ALL" | MealType> = [
  "ALL",
  "BREAKFAST",
  "SNACK_1",
  "LUNCH",
  "SNACK_2",
  "DINNER",
];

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
  const handleSelectMeal = (nextMeal: "ALL" | MealType) => setSelectedMeal(nextMeal);

  // Desktop vertical carousel: track slides to the active pane, viewport animates its height
  const activeSlideIndex = MEAL_ORDER.indexOf(selectedMeal);
  const railRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [pane, setPane] = useState({ offset: 0, height: 0, minHeight: 0 });

  useLayoutEffect(() => {
    const slide = slideRefs.current[activeSlideIndex];
    const rail = railRef.current;
    if (!slide || !rail) return;
    const measure = () =>
      setPane({
        offset: slide.offsetTop,
        height: slide.offsetHeight,
        minHeight: rail.offsetHeight,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slide);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [activeSlideIndex]);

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

  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const [mobileIndex, setMobileIndex] = useState(0);
  const scrollToMobileMeal = (index: number) => {
    const track = mobileTrackRef.current;
    if (!track) return;
    // gap-3 (12px) between cards
    track.scrollTo({ left: index * (track.clientWidth + 12), behavior: "smooth" });
  };

  const formattedDateTitle = isToday(selectedDate)
    ? `${tDashboard("today")}, ${format(selectedDate, "d MMMM yyyy", { locale: dateLocale })}`
    : format(selectedDate, "d MMMM yyyy", { locale: dateLocale });

  const isAllSelected = selectedMeal === "ALL";
  const totalKcal = Math.max(1, totals.calories);
  const loggedMeals = mealsConfig.filter((m) => m.entries.length > 0);

  const renderEntryRow = (item: FoodLogEntryResponse) => (
    <div
      key={item.id}
      className="group flex items-center justify-between gap-3 py-1.5 px-3 rounded-[10px] hover:bg-secondary/50 transition-colors"
    >
      <div className="min-w-0 flex-1 flex items-center gap-2">
        <span className="text-sm font-normal text-foreground/90 group-hover:text-foreground truncate transition-colors">
          {item.name}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-3 tabular-nums">
          <span className="hidden lg:inline text-[11px] text-muted-foreground/70">
            {tMeals("proteinAbbr")} {Number(item.protein).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fatAbbr")} {Number(item.fat).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("carbsAbbr")} {Number(item.carbs).toFixed(0)}
            <span className="mx-1 text-muted-foreground/30">|</span>
            {tMeals("fiberAbbr")} {Number(item.fiber || 0).toFixed(0)}
          </span>
          <span className="inline-block w-[68px] text-right text-xs font-semibold text-foreground">
            {Number(item.calories).toFixed(0)} {tMeals("kcal")}
          </span>
        </div>

        <div className="flex items-center gap-0.5 -my-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            onClick={() => setEditingEntry(item)}
            aria-label={tMeals("editEntry")}
            className="inline-flex items-center justify-center size-6 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-[7px] transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteEntry(item.id)}
            aria-label={tMeals("deleteEntry")}
            className="inline-flex items-center justify-center size-6 text-muted-foreground hover:text-destructive hover:bg-destructive-container rounded-[7px] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Date Navigation Bar */}
      <div className="flex items-center justify-start px-4 sm:px-5 py-3.5 rounded-[16px] bg-card border border-border/80 shadow-sm">
        <div className="flex items-center gap-2">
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

        </div>
      </div>

      {/* Daily Nutrition & Goals Progress Bar */}
      <DailyGoalsCard totals={totals} />

      {/* Mobile: meal carousel with tab switcher */}
      <div className="md:hidden flex flex-col gap-3">
        <div role="tablist" className="grid grid-cols-5 gap-1 p-1 rounded-[16px] bg-card border border-border/80">
          {mealsConfig.map((meal, index) => {
            const isActive = index === mobileIndex;
            const mealHasItems = meal.entries.length > 0;
            return (
              <button
                key={meal.mealType}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={meal.title}
                onClick={() => scrollToMobileMeal(index)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-[12px] border transition-colors cursor-pointer ${
                  isActive
                    ? "bg-primary/15 border-primary/40 shadow-sm"
                    : "border-transparent"
                }`}
              >
                <span className={isActive ? "text-foreground" : mealHasItems ? "text-primary" : "text-muted-foreground"}>
                  {meal.icon}
                </span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? "font-semibold text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {mealHasItems ? Math.round(meal.subtotal.calories) : "—"}
                </span>
              </button>
            );
          })}
        </div>

        <div
          ref={mobileTrackRef}
          onScroll={(e) => {
            const track = e.currentTarget;
            setMobileIndex(Math.round(track.scrollLeft / (track.clientWidth + 12)));
          }}
          className="flex items-start gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar"
        >
          {mealsConfig.map((meal) => (
            <div key={meal.mealType} className="w-full shrink-0 snap-start">
              <MealSection
                mealType={meal.mealType}
                title={meal.title}
                icon={meal.icon}
                date={dateStr}
                entries={meal.entries}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop: Master-Detail Daily Meals */}
      <section className="hidden md:grid md:grid-cols-[260px_minmax(0,1fr)] rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden min-h-[340px]">
        {/* Left Master Rail */}
        <div className="border-r border-border/70 bg-secondary/25">
        <div ref={railRef} className="p-2.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleSelectMeal("ALL")}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[12px] text-left transition-all cursor-pointer border mb-1 ${
              isAllSelected
                ? "bg-primary/15 border-primary/40 shadow-sm"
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
                    ? "font-semibold text-foreground"
                    : "font-medium text-foreground"
                  : isAllSelected
                  ? "text-foreground/70"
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
            const isSelected = meal.mealType === selectedMeal;
            const mealHasItems = meal.entries.length > 0;
            const sharePct = mealHasItems
              ? Math.min(100, Math.round((meal.subtotal.calories / totalKcal) * 100))
              : 0;

            return (
              <div
                key={meal.mealType}
                className={`group relative rounded-[12px] transition-all border ${
                  isSelected
                    ? "bg-primary/15 border-primary/40 shadow-sm"
                    : "border-transparent hover:bg-background/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectMeal(meal.mealType)}
                  className="w-full px-3 py-2.5 text-left cursor-pointer flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-primary/20 text-foreground"
                            : mealHasItems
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
                            ? "font-semibold text-foreground"
                            : "font-medium text-foreground"
                          : isSelected
                          ? "text-foreground/70"
                          : "text-muted-foreground/60"
                      }`}
                    >
                      {mealHasItems ? Math.round(meal.subtotal.calories) : "—"}
                    </span>
                  </div>

                  {mealHasItems && (
                    <div className={`w-full h-1 rounded-full overflow-hidden ${isSelected ? "bg-foreground/15" : "bg-secondary"}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${isSelected ? "bg-primary" : "bg-primary/70"}`}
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
                  className={`absolute right-2 top-2.5 h-7 w-7 rounded-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all cursor-pointer ${
                    isSelected
                      ? "text-foreground/80 hover:text-foreground hover:bg-primary/20"
                      : "text-muted-foreground hover:text-primary hover:bg-accent-container"
                  }`}
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
        </div>

        {/* Right Detail Pane: vertical carousel */}
        <div
          className="min-w-0 overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ height: pane.height || pane.minHeight || 400 }}
        >
          <div
            className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{ transform: `translateY(-${pane.offset}px)` }}
          >
          <div
            ref={(el) => {
              slideRefs.current[0] = el;
            }}
            inert={!isAllSelected}
            aria-hidden={!isAllSelected}
            className="flex flex-col"
            style={{ minHeight: pane.minHeight || undefined }}
          >
          {loggedMeals.length > 0 ? (
              <div>
                {loggedMeals.map((meal, mealIdx) => (
                  <Fragment key={meal.mealType}>
                    {mealIdx > 0 && (
                      <div className="px-5">
                        <Separator className="bg-border/60" />
                      </div>
                    )}
                    <div className="px-4 py-3.5 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-[9px] bg-accent-container text-primary flex items-center justify-center shrink-0">
                            {meal.icon}
                          </span>
                          <h4 className="text-base font-semibold tracking-tight text-foreground leading-snug">
                            {meal.title}
                          </h4>
                          <span className="text-xs font-medium text-primary bg-accent-container/70 px-2 py-0.5 rounded-[8px] tabular-nums">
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
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[8px] text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                        >
                          <PlusIcon className="w-3.5 h-3.5" />
                          <span>{tMeals("addFood")}</span>
                        </button>
                      </div>
                      <div className="flex flex-col pl-1">
                        {meal.entries.map((entry, entryIdx) => (
                          <Fragment key={entry.id}>
                            {entryIdx > 0 && (
                              <div className="px-3">
                                <Separator className="bg-border/45" />
                              </div>
                            )}
                            {renderEntryRow(entry)}
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </Fragment>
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
            )}
          </div>

          {mealsConfig.map((activeMeal, index) => {
            const isActive = activeMeal.mealType === selectedMeal;
            return (
            <div
              key={activeMeal.mealType}
              ref={(el) => {
                slideRefs.current[index + 1] = el;
              }}
              inert={!isActive}
              aria-hidden={!isActive}
              className="flex flex-col"
              style={{ minHeight: pane.minHeight || undefined }}
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold tracking-tight text-foreground leading-snug">
                    {activeMeal.title}
                  </h3>
                  {activeMeal.entries.length > 0 ? (
                    <p className="text-[11px] text-muted-foreground/70 tabular-nums mt-0.5">
                      <span className="text-xs font-semibold text-primary">
                        {Math.round(activeMeal.subtotal.calories)} {tMeals("kcal")}
                      </span>
                      <span className="mx-1.5 text-muted-foreground/30">|</span>
                      {tMeals("proteinAbbr")} {Math.round(activeMeal.subtotal.protein)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fatAbbr")} {Math.round(activeMeal.subtotal.fat)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("carbsAbbr")} {Math.round(activeMeal.subtotal.carbs)}
                      <span className="mx-1 text-muted-foreground/30">|</span>
                      {tMeals("fiberAbbr")} {Math.round(activeMeal.subtotal.fiber)}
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

              <div className="px-5">
                <Separator className="bg-border/60" />
              </div>

              <div className="flex-1 p-3">
                {activeMeal.entries.length > 0 ? (
                  <div className="flex flex-col">
                    {activeMeal.entries.map((entry, entryIdx) => (
                      <Fragment key={entry.id}>
                        {entryIdx > 0 && (
                          <div className="px-3">
                            <Separator className="bg-border/45" />
                          </div>
                        )}
                        {renderEntryRow(entry)}
                      </Fragment>
                    ))}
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
            </div>
            );
          })}
          </div>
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
