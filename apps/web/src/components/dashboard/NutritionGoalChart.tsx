"use client";
import { useState, useEffect } from "react";
import { useFoodLogSummary } from "@/app/hooks/useFoodLog";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { format, parseISO, isSameMonth } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { Activity, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

interface MetricConfig {
  key: "caloriesPct" | "proteinPct" | "fiberPct" | "carbsPct" | "fatPct";
  rawKey: "calories" | "protein" | "fiber" | "carbs" | "fat";
  color: string;
  dash?: string;
  strokeWidth: number;
  goalKey: "calories" | "protein" | "fiber" | "carbs" | "fat";
}

const METRICS: MetricConfig[] = [
  {
    key: "caloriesPct",
    rawKey: "calories",
    color: "var(--accent)",
    strokeWidth: 2.5,
    goalKey: "calories",
  },
  {
    key: "proteinPct",
    rawKey: "protein",
    color: "var(--ink-primary)",
    strokeWidth: 2,
    goalKey: "protein",
  },
  {
    key: "carbsPct",
    rawKey: "carbs",
    color: "var(--ink-secondary)",
    dash: "4 4",
    strokeWidth: 1.75,
    goalKey: "carbs",
  },
  {
    key: "fatPct",
    rawKey: "fat",
    color: "var(--ink-tertiary)",
    dash: "2 2",
    strokeWidth: 1.75,
    goalKey: "fat",
  },
  {
    key: "fiberPct",
    rawKey: "fiber",
    color: "var(--border-active)",
    dash: "6 3",
    strokeWidth: 1.5,
    goalKey: "fiber",
  },
];

interface NutritionGoalChartProps {
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  visibleMonth?: Date;
}

interface ChartClickEvent {
  activePayload?: Array<{
    payload?: {
      date?: string;
    };
  }>;
}

export function NutritionGoalChart({
  selectedDate,
  onSelectDate,
  visibleMonth,
}: NutritionGoalChartProps) {
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const tMeals = useTranslations("meals");
  const dateLocale = locale === "en" ? enUS : uk;

  const getMetricLabel = (key: string) => {
    switch (key) {
      case "caloriesPct":
        return t("calories");
      case "proteinPct":
        return t("protein");
      case "fiberPct":
        return t("fiber");
      case "carbsPct":
        return t("carbs");
      case "fatPct":
        return t("fat");
      default:
        return key;
    }
  };

  const getMetricUnit = (key: string) => {
    return key === "caloriesPct" ? tMeals("kcal") : tMeals("grams");
  };

  const [mounted, setMounted] = useState(false);
  const { data: summaryData } = useFoodLogSummary();

  const selectedDisplayDate = format(selectedDate, "dd.MM");

  // Selected metrics: default to Hero metrics (calories & protein)
  const [activeMetrics, setActiveMetrics] = useState<string[]>([
    "caloriesPct",
    "proteinPct",
  ]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleMetric = (key: string) => {
    setActiveMetrics((prev) => {
      if (prev.includes(key)) {
        // Prevent deselecting everything: keep at least 1
        if (prev.length <= 1) return prev;
        return prev.filter((m) => m !== key);
      }
      return [...prev, key];
    });
  };

  const allDays = summaryData?.days || [];
  const activeMonth = visibleMonth ?? selectedDate;
  const days = allDays.filter((day) => {
    try {
      return isSameMonth(parseISO(day.date), activeMonth);
    } catch {
      return false;
    }
  });
  const goals = summaryData?.goals || {
    calories: 2200,
    maintenanceCalories: 2850,
    protein: 150,
    carbs: 230,
    fat: 65,
    fiber: 30,
    maintenancePct: 129.5,
  };

  // Format data for Recharts
  const chartData = days.map((day) => {
    let formattedDate = day.date;
    try {
      formattedDate = format(parseISO(day.date), "dd.MM");
    } catch {
      // fallback
    }

    return {
      date: day.date,
      displayDate: formattedDate,
      caloriesPct: day.caloriesPct,
      proteinPct: day.proteinPct,
      carbsPct: day.carbsPct,
      fatPct: day.fatPct,
      fiberPct: day.fiberPct,
      // Raw values for tooltip
      calories: day.calories,
      protein: day.protein,
      carbs: day.carbs,
      fat: day.fat,
      fiber: day.fiber,
      status: day.status,
    };
  });

  return (
    <section className="rounded-[16px] border border-border/80 bg-card shadow-sm overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-border/70 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[12px] bg-accent-container text-primary flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-foreground leading-snug">
            {t("chartTitle")}
          </h2>
        </div>

        {/* Metric Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {METRICS.map((metric) => {
            const isChecked = activeMetrics.includes(metric.key);
            return (
              <button
                key={metric.key}
                type="button"
                onClick={() => toggleMetric(metric.key)}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[10px] text-xs font-medium transition-all border cursor-pointer ${
                  isChecked
                    ? "bg-background border-border-active text-foreground shadow-sm"
                    : "bg-secondary/50 border-border/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border transition-colors ${
                    isChecked
                      ? "text-primary-foreground"
                      : "border-muted-foreground/30 bg-transparent"
                  }`}
                  style={{
                    backgroundColor: isChecked ? metric.color : "transparent",
                    borderColor: isChecked ? metric.color : undefined,
                  }}
                >
                  {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
                <span>{getMetricLabel(metric.key)}</span>
                {metric.dash && (
                  <span className="text-[10px] text-muted-foreground/80 font-mono tracking-tighter">
                    {metric.dash === "4 4" ? "---" : metric.dash === "2 2" ? "···" : "-·-"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {!mounted ? (
          <div className="h-[280px] w-full bg-muted/20 animate-pulse rounded-xl flex items-center justify-center text-xs text-muted-foreground">
            {t("chartLoading")}
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[280px] w-full flex items-center justify-center text-xs text-muted-foreground">
            {t("chartNoData")}
          </div>
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 24, left: -10, bottom: 0 }}
                onClick={(e: unknown) => {
                  const evt = e as ChartClickEvent | undefined;
                  if (evt?.activePayload?.[0]?.payload?.date) {
                    const clickedDateStr = evt.activePayload[0].payload.date;
                    const [y, m, d] = clickedDateStr.split("-").map(Number);
                    onSelectDate(new Date(y, m - 1, d));
                  }
                }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-border/40"
                />

                <XAxis
                  dataKey="displayDate"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[
                    0,
                    (dataMax: number) =>
                      Math.max(
                        Math.ceil((goals.maintenancePct + 15) / 20) * 20,
                        Math.ceil((dataMax + 10) / 20) * 20
                      ),
                  ]}
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                />

                {/* 1. Target Reference Line (100%) */}
                <ReferenceLine
                  y={100}
                  stroke="var(--accent)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />

                {/* 2. Maintenance Reference Line */}
                {goals.maintenancePct > 0 &&
                  Math.abs(goals.maintenancePct - 100) > 1 && (
                    <ReferenceLine
                      y={goals.maintenancePct}
                      stroke="var(--warning)"
                      strokeDasharray="3 3"
                      strokeWidth={1.5}
                    />
                  )}

                {/* Selected Date Indicator Line */}
                <ReferenceLine
                  x={selectedDisplayDate}
                  stroke="currentColor"
                  strokeOpacity={0.3}
                  strokeDasharray="2 2"
                  strokeWidth={1.5}
                />

                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    let fullDateText = data.date;
                    try {
                      fullDateText = format(parseISO(data.date), "d MMMM yyyy (EEEE)", {
                        locale: dateLocale,
                      });
                    } catch {}

                    return (
                      <div className="rounded-xl border bg-card/95 backdrop-blur-sm p-3 shadow-lg text-xs space-y-2 min-w-[200px]">
                        <div className="font-semibold text-foreground border-b pb-1">
                          {fullDateText}
                        </div>
                        <div className="space-y-1">
                          {METRICS.filter((m) => activeMetrics.includes(m.key)).map((m) => {
                            const pct = data[m.key];
                            const raw = data[m.rawKey];
                            const goalVal = goals[m.goalKey];

                            return (
                              <div
                                key={m.key}
                                className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5 font-medium">
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: m.color }}
                                  />
                                  <span>{getMetricLabel(m.key)}:</span>
                                </span>
                                <span className="font-semibold">
                                  {pct}%{" "}
                                  <span className="text-muted-foreground font-normal">
                                    ({raw} / {goalVal} {getMetricUnit(m.key)})
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {data.calories !== undefined && (
                          <div className="pt-1.5 mt-1 border-t border-border/50 text-[11px] space-y-1">
                            <div className="flex justify-between items-center text-muted-foreground">
                              <span>{t("chartToMaintenance", { maintenance: goals.maintenanceCalories })}</span>
                              <span className={goals.maintenanceCalories - data.calories >= 0 ? "text-status-deficit font-semibold" : "text-status-surplus font-semibold"}>
                                {goals.maintenanceCalories - data.calories >= 0 ? "+" : ""}
                                {(goals.maintenanceCalories - data.calories).toFixed(1)} {tMeals("kcal")}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-muted-foreground">
                              <span>{t("chartToTarget", { calories: goals.calories })}</span>
                              <span className="font-semibold text-foreground">
                                {goals.calories - data.calories >= 0 ? "+" : ""}
                                {(goals.calories - data.calories).toFixed(1)} {tMeals("kcal")}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />

                {/* Render a Line for each active metric */}
                {METRICS.map((metric) => {
                  if (!activeMetrics.includes(metric.key)) return null;
                  return (
                    <Line
                      key={metric.key}
                      type="monotone"
                      dataKey={metric.key}
                      name={getMetricLabel(metric.key)}
                      stroke={metric.color}
                      strokeWidth={metric.strokeWidth}
                      strokeDasharray={metric.dash}
                      dot={{
                        r: metric.key === "caloriesPct" ? 4.5 : 3.5,
                        fill: metric.color,
                        stroke: "var(--bg-light)",
                        strokeWidth: 1.5,
                        strokeDasharray: "none",
                      }}
                      activeDot={{
                        r: 7,
                        fill: metric.color,
                        stroke: "var(--bg-light)",
                        strokeWidth: 2,
                        strokeDasharray: "none",
                      }}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
