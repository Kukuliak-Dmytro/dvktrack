"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { RecipeResponse } from "@dvktrack/shared/schemas";
import { useDeleteRecipe } from "@/app/hooks/useRecipes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function RecipeDelete({
  children,
  recipe,
}: {
  children: React.ReactNode;
  recipe: RecipeResponse;
}) {
  const t = useTranslations("forms");
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const { mutate: deleteRecipe, isPending } = useDeleteRecipe();

  const onDelete = () => {
    deleteRecipe(recipe.id!, {
      onSuccess: () => {
        toast.success(tToast("recipeDeleted"));
        setIsOpen(false);
      },
      onError: () => {
        toast.error(tToast("recipeDeleteFailed"));
      },
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("deleteRecipe")}</DialogTitle>
          <DialogDescription>
            {t("deleteRecipeConfirmation", { name: recipe.name })}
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
            {t("delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
