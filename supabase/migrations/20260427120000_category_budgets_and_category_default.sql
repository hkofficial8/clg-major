-- Broad categories live in `transactions.category` (text). Tags remain jsonb array on `transactions.tags`.
-- Optional: default new/empty category display to Uncategorized at application level; DB default helps inserts.

ALTER TABLE public.transactions
  ALTER COLUMN category SET DEFAULT 'Uncategorized';

UPDATE public.transactions
SET category = 'Uncategorized'
WHERE category IS NULL OR trim(category) = '';

COMMENT ON COLUMN public.transactions.category IS 'Broad category label (e.g. Food, Bills). Use Uncategorized when unset.';
COMMENT ON COLUMN public.transactions.tags IS 'Custom user tags (jsonb text array).';

-- Per-user monthly spend limits for dashboard progress bars
CREATE TABLE IF NOT EXISTS public.category_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  category_name text NOT NULL,
  monthly_limit numeric NOT NULL DEFAULT 0 CHECK (monthly_limit >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category_name)
);

CREATE INDEX IF NOT EXISTS idx_category_budgets_user_id ON public.category_budgets (user_id);

COMMENT ON TABLE public.category_budgets IS 'Optional monthly spend cap per broad category for SpendFlow Categorization dashboard.';

ALTER TABLE public.category_budgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own category_budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Users insert own category_budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Users update own category_budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Users delete own category_budgets" ON public.category_budgets;

CREATE POLICY "Users read own category_budgets"
  ON public.category_budgets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own category_budgets"
  ON public.category_budgets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own category_budgets"
  ON public.category_budgets FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own category_budgets"
  ON public.category_budgets FOR DELETE
  USING (auth.uid() = user_id);
