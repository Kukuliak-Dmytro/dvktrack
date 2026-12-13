"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { IngredientResponse } from "@dvktrack/shared/schemas";
import { useDeleteIngredient } from "@/app/hooks/useIngredients";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function IngredientDelete({
  children,
  ingredient,
}: {
  children: React.ReactNode;
  ingredient: IngredientResponse;
}) {
  const t = useTranslations("forms");
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const { mutate: deleteIngredient, isPending } = useDeleteIngredient();

  const onDelete = () => {
    deleteIngredient(ingredient.id!, {
      onSuccess: () => {
        toast.success(tToast("ingredientDeleted"));
        setIsOpen(false);
      },
      onError: () => {
        toast.error(tToast("ingredientDeleteFailed"));
      },
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("deleteIngredient")}</DialogTitle>
          <DialogDescription>
            {t("deleteIngredientConfirmation", { name: ingredient.name })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isPending}>
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onDelete}
            disabled={isPending}>
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? t("deleting") : t("delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
