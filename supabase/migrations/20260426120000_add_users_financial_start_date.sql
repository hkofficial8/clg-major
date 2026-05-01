-- OPTIONAL: SpendFlow can run without this column — the API derives the dashboard cutoff from
-- MIN(bank_accounts.created_at) per user. Apply this migration when you want a denormalized
-- users.financial_start_date for reporting, admin tools, or future features.
--
-- SpendFlow: anchor dashboard & reporting to the day the user added their first bank account.
-- Nullable until first account exists; backfilled from earliest active bank_accounts.created_at.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS financial_start_date date;

COMMENT ON COLUMN public.users.financial_start_date IS
  'First day SpendFlow financial data counts from (set when first bank account is added). Dashboard recent txns use date >= this.';

-- Backfill for users who already have accounts but no anchor date
UPDATE public.users u
SET financial_start_date = sub.first_day,
    updated_at = now()
FROM (
  SELECT
    user_id,
    (MIN(created_at) AT TIME ZONE 'UTC')::date AS first_day
  FROM public.bank_accounts
  WHERE is_active = true
  GROUP BY user_id
) sub
WHERE u.id = sub.user_id
  AND u.financial_start_date IS NULL;
