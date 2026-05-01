# SpendFlow — Backend Context (concise)

> Last updated: 2026-04-26

This file is a **compact orientation** for agents. **Canonical** route tables, column-level schema, and long-form notes live in **[server.md](./server.md)** (same folder).

---

## Stack & entry

- **Node + Express** — `app.js` mounts routes under `/api/*`; `server.js` bootstraps HTTP + `emailSyncJob`.
- **DB:** Supabase PostgreSQL via **`supabaseAdmin`** (service role) in services/controllers — always constrain by `user_id` / `req.user.id`.
- **Auth:** `protect` → JWT via `authMiddleware` (`supabase.auth.getUser`).
- **Gmail gate:** `requireGmailConnected` is now ONLY on **`/api/transactions`** for email syncing. It is NOT applied to `/api/bills`, `/api/accounts`, `/api/dashboard`, `/api/networth`, `/api/categorization`, or `/api/analytics`.

---

## Notable API surfaces

| Mount | Middleware | Purpose |
|-------|------------|---------|
| `/api/categorization` | `protect` | Categorization dashboard: `GET :userId/summary`, `GET :userId/transactions/:category`, `POST :userId/budget`. **403** if `:userId` ≠ `req.user.id`. |
| `/api/analytics` | `protect` | Legacy / complementary analytics (`/spending/:userId`, category-summary, MoM, tag-insights, ai-insights). |
| `/api/transactions` | `protect` + Gmail gate | CRUD, groups, splits. **List `search`** matches `description`, `category`, `payee`, and **`tags::text`** (substring). Gmail gate only restricts syncing, manual add is allowed. |
| `/api/dashboard`, `/api/networth`, `/api/accounts` | `protect` | Onboarding-friendly reads/writes. |
| `/api/bills` | `protect` | Recurring bills management. Bills no longer require Gmail connection. |

---

## Data model additions & considerations

- **`public.category_budgets`** — `(user_id, category_name)` unique, `monthly_limit` ≥ 0; RLS for `auth.uid()` (Express still uses service role + explicit `user_id` filter).
- **`transactions.category`** — default **`Uncategorized`**; backfill null/blank.
- **`transactions.tags`** — **jsonb** array of custom strings.
- **`public.recurring_transactions`** — Does **NOT** have an `account_id` column. Account linkages for bills are either derived dynamically from `linked_transaction_id` or supplied at the time of marking a bill as paid.

---

## Key implementation files

| Area | Files |
|------|--------|
| Categorization | `services/categorizationService.js`, `controllers/categorizationController.js`, `routes/categorizationRoutes.js`, `validators/categorizationValidator.js` |
| Analytics | `services/analyticsService.js`, `controllers/analyticsController.js`, `routes/analyticsRoutes.js` |
| Dashboard cutoff | `services/dashboardService.js` — `resolveFinancialStartDate` (earliest active `bank_accounts.created_at` UTC date) |
| Bills | `controllers/billController.js`, `routes/billRoutes.js` |
| Smoke test | `npm run test:analytics-guard` — `tests/analytics-spending-guard.test.mjs` (no DB) |

---

## Responses

Standard envelope: **`{ success, message, data?, error? }`** (`utils/apiResponse.js`).
