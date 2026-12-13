"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DailyGoal,
  DailyGoalInput,
  DailyGoalSchema,
  GoalType,
} from "@dvktrack/shared/schemas";
import { useDailyGoals, useUpdateDailyGoals } from "@/app/hooks/useGoals";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, TrendingDown, TrendingUp, Scale } from "lucide-react";
import { useTranslations } from "next-intl";

export function DailyGoalsModal({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("goalsModal");
  const { data: goals } = useDailyGoals();
  const { mutate: updateGoals, isPending } = useUpdateDailyGoals();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<DailyGoalInput, unknown, DailyGoal>({
    resolver: zodResolver(DailyGoalSchema),
    values: goals
      ? {
          goalType: (goals.goalType as GoalType) || "WEIGHT_LOSS",
          calories: goals.calories,
          maintenanceCalories: goals.maintenanceCalories ?? 2850,
          protein: goals.protein,
          carbs: goals.carbs,
          fat: goals.fat,
          fiber: goals.fiber,
        }
      : {
          goalType: "WEIGHT_LOSS",
          calories: 2200,
          maintenanceCalories: 2850,
          protein: 150,
          carbs: 230,
          fat: 65,
          fiber: 30,
        },
  });

  const selectedGoalType =
    useWatch({ control, name: "goalType" }) || "WEIGHT_LOSS";
  const watchedCalories = useWatch({ control, name: "calories" }) || 2200;
  const watchedMaintenance =
    useWatch({ control, name: "maintenanceCalories" }) || 2850;

  const diffVsMaintenance =
    Number(watchedCalories) - Number(watchedMaintenance);
  const weeklyFatChangeKg = ((Math.abs(diffVsMaintenance) * 7) / 7700).toFixed(
    2
  );

  const onSubmit = (data: DailyGoal) => {
    updateGoals(data, {
      onSuccess: () => {
        onOpenChange(false);
      },
    });
  };

  const strategies: Array<{
    value: GoalType;
    label: string;
    icon: typeof TrendingDown;
  }> = [
    { value: "WEIGHT_LOSS", label: t("weightLoss"), icon: TrendingDown },
    { value: "MUSCLE_GAIN", label: t("muscleGain"), icon: TrendingUp },
    { value: "MAINTENANCE", label: t("maintenance"), icon: Scale },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* 1. Strategy */}
          <div className="space-y-2">
            <Label className="text-xs font-medium text-foreground">
              {t("strategy")}
            </Label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-secondary/70 border border-border/70">
              {strategies.map((item) => {
                const Icon = item.icon;
                const isActive = selectedGoalType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setValue("goalType", item.value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-[10px] border text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "bg-background text-primary border-border/80 shadow-sm"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/50"
                    }`}>
                    <Icon className="w-4 h-4" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Calories: Maintenance & Target */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="maintenanceCalories"
                className="text-xs font-medium text-foreground">
                {t("maintenanceBase")}
              </Label>
              <Input
                id="maintenanceCalories"
                type="number"
                inputMode="numeric"
                {...register("maintenanceCalories")}
                placeholder="2850"
              />
              {errors.maintenanceCalories && (
                <p className="text-xs text-destructive">
                  {errors.maintenanceCalories.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="calories"
                className="text-xs font-medium text-foreground">
                {t("targetCalories")}
              </Label>
              <Input
                id="calories"
                type="number"
                inputMode="numeric"
                {...register("calories")}
                placeholder="2200"
              />
              {errors.calories && (
                <p className="text-xs text-destructive">
                  {errors.calories.message}
                </p>
              )}
            </div>
          </div>

          {/* Diff Summary */}
          <div className="p-3 rounded-[12px] bg-primary/5 border border-primary/20 text-xs flex items-center justify-between gap-2 tabular-nums">
            <span>
              {diffVsMaintenance < 0 ? (
                <span className="text-status-deficit font-semibold">
                  {t("dailyDeficit", { calories: Math.abs(diffVsMaintenance) })}
                </span>
              ) : diffVsMaintenance > 0 ? (
                <span className="text-status-surplus font-semibold">
                  {t("dailySurplus", { calories: diffVsMaintenance })}
                </span>
              ) : (
                <span className="font-semibold text-foreground">
                  {t("exactMaintenance")}
                </span>
              )}
            </span>
            {diffVsMaintenance !== 0 && (
              <span className="text-muted-foreground shrink-0">
                {t("weeklyFatChange", { kg: weeklyFatChangeKg })}
              </span>
            )}
          </div>

          {/* 3. Macros */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label
                htmlFor="protein"
                className="text-xs font-medium text-foreground">
                {t("protein")}
              </Label>
              <Input
                id="protein"
                type="number"
                inputMode="decimal"
                {...register("protein")}
                placeholder="150"
              />
              {errors.protein && (
                <p className="text-xs text-destructive">
                  {errors.protein.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="fat"
                className="text-xs font-medium text-foreground">
                {t("fat")}
              </Label>
              <Input
                id="fat"
                type="number"
                inputMode="decimal"
                {...register("fat")}
                placeholder="65"
              />
              {errors.fat && (
                <p className="text-xs text-destructive">{errors.fat.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="carbs"
                className="text-xs font-medium text-foreground">
                {t("carbs")}
              </Label>
              <Input
                id="carbs"
                type="number"
                inputMode="decimal"
                {...register("carbs")}
                placeholder="230"
              />
              {errors.carbs && (
                <p className="text-xs text-destructive">
                  {errors.carbs.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="fiber"
                className="text-xs font-medium text-foreground">
                {t("fiber")}
              </Label>
              <Input
                id="fiber"
                type="number"
                inputMode="decimal"
                {...register("fiber")}
                placeholder="30"
              />
              {errors.fiber && (
                <p className="text-xs text-destructive">
                  {errors.fiber.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
