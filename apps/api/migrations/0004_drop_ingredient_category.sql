-- Drop unused category column and its index from ingredients
DROP INDEX IF EXISTS "ingredients_category_idx";
ALTER TABLE "ingredients" DROP COLUMN "category";
