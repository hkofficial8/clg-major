-- Run in Supabase → SQL Editor if you see:
--   "Could not find the 'account_id' column of 'recurring_transactions' in the schema cache"
-- Idempotent: safe to run more than once.

ALTER TABLE public.recurring_transactions
  ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES public.bank_accounts (id) ON DELETE SET NULL;

ALTER TABLE public.recurring_transactions
  ADD COLUMN IF NOT EXISTS linked_transaction_id uuid REFERENCES public.transactions (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_recurring_transactions_user_next
  ON public.recurring_transactions (user_id, next_due_date);

CREATE INDEX IF NOT EXISTS idx_recurring_transactions_account_id
  ON public.recurring_transactions (account_id);

COMMENT ON COLUMN public.recurring_transactions.account_id IS 'Bank account for manual bills and for posting pay expense; may be derived from linked_transaction at pay time.';

COMMENT ON COLUMN public.recurring_transactions.linked_transaction_id IS 'Optional anchor transaction when bill was created from ledger.';

-- Refresh PostgREST so the Data API / schema cache sees new columns immediately.
NOTIFY pgrst, 'reload schema';
