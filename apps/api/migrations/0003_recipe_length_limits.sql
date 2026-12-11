-- Enforce DB-level length limits on recipes.name (max 250) and recipes.description (max 100)
CREATE TRIGGER IF NOT EXISTS "recipes_validate_length_insert"
BEFORE INSERT ON "recipes"
FOR EACH ROW
BEGIN
  SELECT CASE
    WHEN length(NEW."name") > 250 THEN
      RAISE(ABORT, 'Recipe name must be at most 250 characters')
    WHEN NEW."description" IS NOT NULL AND length(NEW."description") > 100 THEN
      RAISE(ABORT, 'Recipe description must be at most 100 characters')
  END;
END;

CREATE TRIGGER IF NOT EXISTS "recipes_validate_length_update"
BEFORE UPDATE OF "name", "description" ON "recipes"
FOR EACH ROW
BEGIN
  SELECT CASE
    WHEN length(NEW."name") > 250 THEN
      RAISE(ABORT, 'Recipe name must be at most 250 characters')
    WHEN NEW."description" IS NOT NULL AND length(NEW."description") > 100 THEN
      RAISE(ABORT, 'Recipe description must be at most 100 characters')
  END;
END;
