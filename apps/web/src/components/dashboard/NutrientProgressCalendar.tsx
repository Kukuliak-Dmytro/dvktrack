"use client";
import { useEffect, useState } from "react";
import { useFoodLogSummary } from "@/app/hooks/useFoodLog";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
} from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";

interface NutrientProgressCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  visibleMonth?: Date;
  onMonthChange?: (month: Date) => void;
  compact?: boolean;
}

export function NutrientProgressCalendar({
  selectedDate,
  onSelectDate,
  visibleMonth,
  onMonthChange,
  compact = false,
}: NutrientProgressCalendarProps) {
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const tMeals = useTranslations("meals");
  const dateLocale = locale === "en" ? enUS : uk;

  const [internalMonth, setInternalMonth] = useState<Date>(
    visibleMonth || selectedDate || new Date()
  );
  const currentMonth = visibleMonth ?? internalMonth;
  const setCurrentMonth = (next: Date | ((prev: Date) => Date)) => {
    const resolved = typeof next === "function" ? next(currentMonth) : next;
    if (onMonthChange) {
      onMonthChange(startOfMonth(resolved));
    } else {
      setInternalMonth(startOfMonth(resolved));
    }
  };
  const { data: summaryData } = useFoodLogSummary();

  useEffect(() => {
    if (!visibleMonth && selectedDate) {
      setInternalMonth(startOfMonth(selectedDate));
    }
  }, [selectedDate, visibleMonth]);

  const daysData = summaryData?.days || [];
  const daysMap = new Map(daysData.map((d) => [d.date, d]));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const allCalendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const handlePrevMonth = () => setCurrentMonth((prev) => subMonths(prev, 1));
  const handleNextMonth = () => setCurrentMonth((prev) => addMonths(prev, 1));
  const handleCurrentMonth = () => setCurrentMonth(new Date());

  const radius = compact ? 14 : 19;
  const svgSize = compact ? 32 : 44;
  const center = svgSize / 2;
  const circumference = 2 * Math.PI * radius;

  const weekDayNames =
    locale === "en"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const calendarGrid = (
    <>
      {/* Weekday headers */}
      <div className={`grid grid-cols-7 gap-1 text-center ${compact ? "mb-1.5" : "mb-2"}`}>
        {weekDayNames.map((dayName, idx) => (
          <div
            key={idx}
            className={`${compact ? "text-[11px] py-0.5" : "text-xs py-1"} font-semibold ${
              idx >= 5 ? "text-rose-500/70 dark:text-rose-400/70" : "text-muted-foreground"
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className={`grid grid-cols-7 ${compact ? "gap-1" : "gap-1.5"} justify-items-center`}>
        {allCalendarDays.map((dayDate) => {
          const dateStr = format(dayDate, "yyyy-MM-dd");
          const log = daysMap.get(dateStr);
          const isSelected = isSameDay(dayDate, selectedDate);
          const isCurMonth = isSameMonth(dayDate, currentMonth);
          const today = isToday(dayDate);

          let ringColor = "";
          let ringProgress = 0;
          let statusTooltip = "";

          if (log) {
            ringProgress = Math.min(100, Math.max(5, log.caloriesPct));

            if (log.status === "DEFICIT") {
              ringColor = "var(--accent)";
              statusTooltip = `🟢 ${t("calendarDeficit")}: ${log.calories} ${tMeals("kcal")} (${t("statsDeficit")}: +${log.deficitVsMaintenance} ${tMeals("kcal")})`;
            } else if (log.status === "MAINTENANCE") {
              ringColor = "var(--warning)";
              statusTooltip = `🟡 ${t("calendarMaintenance")}: ${log.calories} ${tMeals("kcal")} (${log.deficitVsMaintenance >= 0 ? "+" : ""}${log.deficitVsMaintenance} ${tMeals("kcal")})`;
            } else {
              ringColor = "var(--destructive)";
              statusTooltip = `🔴 ${t("calendarSurplus")}: ${log.calories} ${tMeals("kcal")}`;
            }
          }

          const strokeDashoffset = circumference - (ringProgress / 100) * circumference;

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dayDate)}
              title={
                log
                  ? `${format(dayDate, "d MMMM", { locale: dateLocale })}: ${statusTooltip}`
                  : `${format(dayDate, "d MMMM", { locale: dateLocale })}: ${t("calendarNoData")}`
              }
              className={`relative ${
                compact ? "w-8 h-8" : "w-11 h-11"
              } flex items-center justify-center rounded-full transition-transform group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                !isCurMonth ? "opacity-30" : "opacity-100"
              } ${
                isSelected ? "scale-105 z-10" : "hover:scale-105"
              }`}
            >
              {/* SVG Progress Ring */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 ${svgSize} ${svgSize}`}
              >
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={compact ? "2" : "2.5"}
                  className={log ? "text-muted/40" : "text-muted/15"}
                />

                {log && ringProgress > 0 && (
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={compact ? "2" : "2.5"}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${center} ${center})`}
                    className="transition-all duration-500"
                  />
                )}
              </svg>

              {/* Day Number in Center */}
              <div
                className={`relative z-10 flex flex-col items-center justify-center ${
                  compact ? "w-6 h-6 text-[11px]" : "w-[33px] h-[33px] text-xs"
                } rounded-full font-semibold transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : today
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-foreground group-hover:bg-muted/50"
                }`}
              >
                <span>{format(dayDate, "d")}</span>
                {today && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-primary -mt-0.5" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );

  if (compact) {
    return (
      <div className="w-[272px] p-3">
        <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-border/70">
          <span className="text-sm font-semibold capitalize text-foreground">
            {format(currentMonth, "LLLL yyyy", { locale: dateLocale })}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCurrentMonth}
              className="text-[11px] h-7 px-2 rounded-[10px] text-muted-foreground hover:text-foreground"
            >
              {t("today")}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handlePrevMonth}
              className="h-7 w-7 rounded-[10px]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleNextMonth}
              className="h-7 w-7 rounded-[10px]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
        {calendarGrid}
      </div>
    );
  }

  return (
    <section className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[12px] bg-accent-container text-primary flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-foreground capitalize leading-snug">
            {format(currentMonth, "LLLL yyyy", { locale: dateLocale })}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCurrentMonth}
            className="text-xs font-medium h-9 px-3 rounded-[12px] text-muted-foreground hover:text-foreground"
          >
            {t("today")}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handlePrevMonth}
            className="h-9 w-9 rounded-[12px]"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleNextMonth}
            className="h-9 w-9 rounded-[12px]"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="p-4 sm:p-5">{calendarGrid}</div>
    </section>
  );
}
