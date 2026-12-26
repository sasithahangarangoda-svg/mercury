-- Proper column for appearance prefs (replaces supportContact JSON bag hack).
ALTER TABLE "settings" ADD COLUMN IF NOT EXISTS "uiPreferences" JSONB;

-- Move any theme bag previously stuffed into supportContact.
UPDATE "settings"
SET
  "uiPreferences" = COALESCE(
    "uiPreferences",
    CASE
      WHEN "supportContact" LIKE 'mercury.ui.v1:%'
      THEN (
        substring("supportContact" from length('mercury.ui.v1:') + 1)::jsonb
      ) -> 'theme'
      ELSE NULL
    END
  ),
  "supportContact" = CASE
    WHEN "supportContact" LIKE 'mercury.ui.v1:%' THEN NULL
    ELSE "supportContact"
  END;
