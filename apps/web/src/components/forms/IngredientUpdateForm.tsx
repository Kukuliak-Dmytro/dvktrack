"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  UpdateIngredient,
  UpdateIngredientSchema,
  IngredientResponse,
} from "@dvktrack/shared/schemas";
import { useUpdateIngredient } from "@/app/hooks/useIngredients";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface IngredientUpdateFormProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  ingredient: IngredientResponse;
}

export function IngredientUpdateForm({
  isOpen,
  onOpenChange,
  ingredient,
}: IngredientUpdateFormProps) {
  const t = useTranslations("ingredients");
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const { mutate: updateIngredient, isPending } = useUpdateIngredient();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(UpdateIngredientSchema),
    defaultValues: ingredient,
  });

  useEffect(() => {
    reset(ingredient);
  }, [ingredient, reset]);

  const onSubmit = (data: UpdateIngredient, e?: React.BaseSyntheticEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    updateIngredient(
      { id: ingredient.id!, ingredient: data },
      {
        onSuccess: () => {
          toast.success(
            tToast("ingredientUpdated", {
              name: data.name || ingredient.name || "",
            })
          );
          onOpenChange(false);
        },
        onError: () => {
          toast.error(
            tToast("ingredientUpdateFailed", {
              name: data.name || ingredient.name || "",
            })
          );
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("editIngredient")}</DialogTitle>
          <DialogDescription>{t("editIngredientDescription")}</DialogDescription>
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
              htmlFor="edit-ing-name"
              className="text-xs font-medium text-foreground">
              {t("name")}
            </Label>
            <Input type="text" id="edit-ing-name" {...register("name")} />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="edit-ing-calories"
              className="text-xs font-medium text-foreground">
              {t("calories")}
            </Label>
            <Input
              type="number"
              step="any"
              inputMode="decimal"
              id="edit-ing-calories"
              {...register("caloriesPer100g")}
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
                htmlFor="edit-ing-protein"
                className="text-xs font-medium text-foreground">
                {t("protein")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="edit-ing-protein"
                {...register("proteinPer100g")}
              />
              {errors.proteinPer100g && (
                <p className="text-xs text-destructive">
                  {errors.proteinPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="edit-ing-fat"
                className="text-xs font-medium text-foreground">
                {t("fat")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="edit-ing-fat"
                {...register("fatPer100g")}
              />
              {errors.fatPer100g && (
                <p className="text-xs text-destructive">
                  {errors.fatPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="edit-ing-carbs"
                className="text-xs font-medium text-foreground">
                {t("carbs")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="edit-ing-carbs"
                {...register("carbsPer100g")}
              />
              {errors.carbsPer100g && (
                <p className="text-xs text-destructive">
                  {errors.carbsPer100g.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="edit-ing-fiber"
                className="text-xs font-medium text-foreground">
                {t("fiber")}
              </Label>
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                id="edit-ing-fiber"
                {...register("fiberPer100g")}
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
              onClick={() => onOpenChange(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("saveIngredient")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
