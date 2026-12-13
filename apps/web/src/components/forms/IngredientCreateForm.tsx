"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  CreateIngredient,
  CreateIngredientSchema,
} from "@dvktrack/shared/schemas";
import { useCreateIngredient } from "@/app/hooks/useIngredients";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function IngredientCreateForm({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("ingredients");
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);
  const { mutate: createIngredient, isPending } = useCreateIngredient();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(CreateIngredientSchema),
    defaultValues: {
      name: "",
      caloriesPer100g: 0 as number,
      proteinPer100g: 0 as number,
      carbsPer100g: 0 as number,
      fatPer100g: 0 as number,
      fiberPer100g: 0 as number,
    },
  });

  const onSubmit = (data: CreateIngredient, e?: React.BaseSyntheticEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    createIngredient(data, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["ingredients"] });
        toast.success(tToast("ingredientCreated", { name: data.name }));
        reset();
        setOpen(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("addIngredient")}</DialogTitle>
          <DialogDescription>{t("createNewDescription")}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleSubmit(onSubmit)(e);
          }}
          className="space-y-4">
          <div className="space-y-2">
            <Label
              htmlFor="create-ing-name"
              className="text-xs font-medium text-foreground">
              {t("name")}
            </Label>
            <Input
              type="text"
              id="create-ing-name"
              {...register("name")}
              placeholder={t("namePlaceholder")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="create-ing-calories"
              className="text-xs font-medium text-foreground">
              {t("calories")}
            </Label>
            <Input
              type="number"
              step="any"
              inputMode="decimal"
              id="create-ing-calories"
              {...register("caloriesPer100g")}
              placeholder={t("caloriesPlaceholder")}
            />
            {errors.caloriesPer100g && (
              <p className="text-xs text-destructive">
                {errors.caloriesPer100g.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-2">
              <Label
                htmlFor="create-ing-protein"
                className="text-xs font-medium text-foreground">
                {t("protein")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="create-ing-protein"
                {...register("proteinPer100g")}
                placeholder={t("proteinPlaceholder")}
              />
              {errors.proteinPer100g && (
                <p className="text-xs text-destructive">
                  {errors.proteinPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="create-ing-fat"
                className="text-xs font-medium text-foreground">
                {t("fat")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="create-ing-fat"
                {...register("fatPer100g")}
                placeholder={t("fatPlaceholder")}
              />
              {errors.fatPer100g && (
                <p className="text-xs text-destructive">
                  {errors.fatPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="create-ing-carbs"
                className="text-xs font-medium text-foreground">
                {t("carbs")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="create-ing-carbs"
                {...register("carbsPer100g")}
                placeholder={t("carbsPlaceholder")}
              />
              {errors.carbsPer100g && (
                <p className="text-xs text-destructive">
                  {errors.carbsPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="create-ing-fiber"
                className="text-xs font-medium text-foreground">
                {t("fiber")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="create-ing-fiber"
                {...register("fiberPer100g")}
                placeholder={t("fiberPlaceholder")}
              />
              {errors.fiberPer100g && (
                <p className="text-xs text-destructive">
                  {errors.fiberPer100g.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("createIngredient")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
