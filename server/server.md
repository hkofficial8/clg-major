# SpendFlow — Backend Context

> Last updated: 2026-04-27

---

## 1. Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js + Express.js |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth (email, phone OTP, Google OAuth bridge) |
| Email Sync | Gmail API (`googleapis`) |
| AI Parsing | Google Gemini 2.0 Flash (fallback) |
| Validation | Zod |
| Logging | Winston + Morgan |
| Security | Helmet, CORS, express-rate-limit, AES-256-GCM |

---

## 2. Folder Structure

```
server/
├── app.js                          # Express config (middleware, routes, error handling)
├── server.js                       # HTTP bootstrap + starts emailSyncJob
├── config/db.js                    # Supabase client init (anon + admin)
├── controllers/
│   ├── authController.js           # Auth endpoints
│   ├── accountController.js        # Bank account CRUD + onboarding
│   ├── dashboardController.js      # Dashboard-only reads (recent linked txns)
│   ├── networthController.js       # Net worth current + history
│   ├── transactionController.js    # Transaction CRUD + summary + monthly-net + categories (+ list search)
│   ├── categorizationController.js # Categorization dashboard: summary, txns by category, budgets
│   ├── analyticsController.js      # /api/analytics — spending-by-tags, legacy category aggregates, AI-style insights
│   ├── billController.js           # Bills/recurring CRUD + calendar + pay
│   ├── groupController.js          # Transaction groups CRUD
│   └── splitController.js          # Transaction splits CRUD
├── services/
│   ├── authService.js              # Supabase Auth ops + Google OAuth + user sync
│   ├── accountService.js           # Bank account logic + adjustBalance + net worth snapshot trigger
│   ├── dashboardService.js        # Dashboard cutoff from first account + recent linked transactions
│   ├── networthService.js          # calculateNetWorth, takeSnapshot (UPSERT daily), getHistory
│   ├── gmailService.js             # Gmail API + email fetch + incremental sync
│   ├── parserService.js            # Email → transaction (regex first, Gemini fallback)
│   ├── transactionService.js       # Parsed email persistence + categorization + dedupe
│   ├── categorizationService.js    # category_budgets + grouped spend + uncategorized counts
│   ├── analyticsService.js         # Scoped analytics (linked, non-hidden, post-tracking-start) + tag splits
│   └── billMatcher.js              # Auto-match transactions to recurring bills
├── middlewares/
│   ├── authMiddleware.js           # JWT verify via supabase.auth.getUser → sets req.user
│   ├── gmailGateMiddleware.js      # requireGmailConnected (bypass: dev@spendflow.local)
│   ├── validateMiddleware.js       # Zod schema validation on req.body
│   ├── rateLimiter.js              # authLimiter (15/15min), generalLimiter (100/15min)
│   └── errorMiddleware.js          # 404 + global error handler
├── validators/
│   ├── accountValidator.js         # accountCreateSchema, accountUpdateSchema
│   ├── transactionValidator.js     # transactionSchema, transactionUpdateSchema, groupSchema, splitSchema
│   ├── billValidator.js            # billSchema, billUpdateSchema, billPaySchema
│   ├── authValidator.js            # Auth request schemas
│   ├── categorizationValidator.js  # categorization timeframe + budget body (Zod)
│   └── gmailValidator.js           # Gmail callback schema
├── routes/
│   ├── authRoutes.js               # /api/auth/*
│   ├── accountRoutes.js            # /api/accounts/*  (protect only, no Gmail gate)
│   ├── dashboardRoutes.js          # /api/dashboard/* (protect only, no Gmail gate)
│   ├── networthRoutes.js           # /api/networth/*  (protect only, no Gmail gate)
│   ├── categorizationRoutes.js     # /api/categorization/* (protect only, no Gmail gate)
│   ├── analyticsRoutes.js          # /api/analytics/* (protect only, no Gmail gate)
│   ├── transactionRoutes.js        # /api/transactions/* (protect + requireGmailConnected)
│   ├── billRoutes.js               # /api/bills/*     (protect + requireGmailConnected)
│   ├── gmailRoutes.js              # /api/gmail/*
│   └── emailRoutes.js              # /api/emails/* (legacy alias)
├── tests/
│   └── analytics-spending-guard.test.mjs  # node:test — IDOR guard + payload shape (no DB)
├── jobs/emailSyncJob.js            # 10-min Gmail cron (3 concurrent workers)
└── utils/
    ├── apiResponse.js              # { success, message, data|error }
    ├── crypto.js                   # AES-256-GCM encrypt/decrypt for Gmail tokens
    └── logger.js                   # Winston setup
```

---

## 3. Database Schema (Supabase PostgreSQL)

### `public.users`
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | Matches `auth.users.id` |
| `email` | text UNIQUE | |
| `phone` | text UNIQUE | |
| `name` | text | |
| `auth_provider` | text | `email` / `phone` / `google` |
| `gmail_connected` | boolean | Default `false` |
| `gmail_connected_email` | text | |
| `gmail_access_token_encrypted` | text | AES-256-GCM |
| `gmail_refresh_token_encrypted` | text | AES-256-GCM |
| `gmail_token_expiry` | timestamptz | |
| `gmail_last_sync` | timestamptz | |
| `financial_start_date` | date nullable | **Optional column** (see `supabase/migrations/`). If absent, dashboard uses earliest `bank_accounts.created_at` (UTC date) as the cutoff. |
| `created_at`, `updated_at` | timestamptz | |

**RLS:** SELECT/UPDATE scoped to `auth.uid() = id`

---

### `public.bank_accounts`
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → users | |
| `bank_name` | text | e.g. "HDFC Savings" |
| `account_type` | text | `savings` / `current` / `wallet` / `credit` |
| `nickname` | text nullable | |
| `last_four` | text nullable | |
| `initial_balance` | numeric | Set at creation, immutable |
| `current_balance` | numeric | Adjusted by transactions |
| `is_active` | boolean | Default `true`; deactivation is soft-delete |
| `created_at`, `updated_at` | timestamptz | |

**Rules:** Max 8 active accounts per user (enforced in `accountService`). Net worth snapshot triggered on create and deactivate.

**RLS:** Full CRUD scoped to `auth.uid() = user_id`

---

### `public.networth_history`
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → users | |
| `date` | date | UNIQUE per user per day |
| `value` | numeric | SUM of active `current_balance` |
| `created_at` | timestamptz | |

**Snapshot logic:** UPSERT on `(user_id, date)` — multiple changes same day overwrite, keeping latest balance.

**Triggered by:** account create, account deactivate, and transaction update that modifies `account_id`.

**RLS:** SELECT/INSERT scoped to `auth.uid() = user_id`

---

### `public.transactions`
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → users | |
| `account_id` | uuid FK → bank_accounts, nullable | **null = unlinked**; set = linked |
| `type` | text | `income` / `expense` |
| `amount` | numeric | |
| `category` | text | Broad category label; default **`Uncategorized`** (see migration). |
| `description` | text nullable | |
| `payee` | text nullable | |
| `date` | timestamptz | |
| `tags` | jsonb | JSON array of custom tag strings; default `[]` |
| `notes` | text nullable | |
| `receipt_url` | text nullable | |
| `is_bookmarked` | boolean | Default `false` |
| `is_hidden` | boolean | Default `false` |
| `group_id` | uuid FK → transaction_groups, nullable | |
| `is_manual` | boolean | `false` = email-synced |
| `source` | text | `manual` / `email` CHECK constraint |
| `email_id` | text nullable | Gmail message ID (unique when not null) |
| `external_id` | text nullable | Gmail thread ID |
| `created_at` | timestamptz | |

**RLS:** Full CRUD scoped to `auth.uid() = user_id`

---

### `public.category_budgets`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → users | |
| `category_name` | text | Matches `transactions.category` broad label |
| `monthly_limit` | numeric | ≥ 0; optional spend cap for Categorization UI |
| `created_at`, `updated_at` | timestamptz | |
| | | **UNIQUE** `(user_id, category_name)` |

**RLS:** SELECT/INSERT/UPDATE/DELETE scoped to `auth.uid() = user_id` (Express uses service role and still filters by `user_id`).

---

### `public.transaction_groups`
| Column | Type |
|--------|------|
| `id` | uuid PK |
| `user_id` | uuid FK |
| `name` | text UNIQUE per user |
| `created_at` | timestamptz |

---

### `public.transaction_splits`
| Column | Type |
|--------|------|
| `id` | uuid PK |
| `parent_id` | uuid FK → transactions |
| `user_id` | uuid FK |
| `amount` | numeric |
| `category`, `payee` | text nullable |
| `created_at` | timestamptz |

---

### `public.recurring_transactions` (Bills)
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK | |
| `name`, `merchant_name`, `tag` | text | |
| `linked_transaction_id` | uuid nullable | FK → `transactions`; set when the bill is created from an existing ledger row |
| `account_id` | uuid nullable | FK → `bank_accounts`; required for **manual** bills; may be set from the linked txn or after pay |
| `amount_type` | text | `fixed` / `variable` |
| `amount` | numeric nullable | |
| `frequency` | text | `weekly` / `monthly` / `yearly` |
| `due_date`, `last_paid_date`, `next_due_date` | date | |
| `reminder_days_before` | integer | Default `3` |
| `auto_detect` | boolean | Match incoming transactions |
| `icon` | text nullable | UI emoji/icon |
| `status` | text | `active` / `paused` / `stopped` |

---

### `public.bill_logs`
| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `recurring_id` | uuid FK → recurring_transactions | |
| `transaction_id` | uuid nullable | |
| `status` | text | `upcoming` / `paid` / `overdue` |
| `date` | date | |
| `amount` | numeric nullable | |

---

## 4. API Endpoints

### Auth — `POST/GET /api/auth/*` (protect where noted)

| Method | Path | Middleware | Description |
|--------|------|-----------|-------------|
| POST | `/register` | authLimiter | Email/password signup |
| POST | `/login` | authLimiter | Email/password login |
| POST | `/phone/send-otp` | authLimiter | Send SMS OTP |
| POST | `/phone/verify-otp` | authLimiter | Verify OTP → session |
| GET | `/google` | — | Google OAuth URL |
| POST | `/google/callback` | — | Exchange code → session + store Gmail tokens |
| GET | `/me` | protect | User profile |
| POST | `/logout` | — | Sign out |
| POST | `/forgot-password` | authLimiter | Reset email |
| POST | `/update-password` | protect | Change password |

---

### Accounts — `/api/accounts` (protect, NO Gmail gate)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/onboarding-status` | `{ hasAccounts, accountCount, setupDate }` |
| POST | `/` | Create bank account (max 8; triggers net worth snapshot) |
| GET | `/` | List active accounts |
| PUT | `/:id` | Update `bank_name`, `account_type`, `nickname`, `last_four` |
| DELETE | `/:id` | Soft-deactivate (`is_active=false`; triggers snapshot) |

**Note:** Balance updates go through `adjustBalance` in `accountService`, called by `transactionController` when `account_id` is set on a transaction.

---

### Dashboard — `/api/dashboard` (protect, NO Gmail gate)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/recent-transactions` | `?limit=` (default 10, max 50). Returns `{ financial_start_date, transactions }`. `financial_start_date` = **UTC calendar date** of earliest active `bank_accounts.created_at` for the user. Rows: **linked**, **`is_hidden=false`**, **`date >=` that day (UTC midnight)**, newest first. Each item includes `linked_account_name`. Optional `users.financial_start_date` migration exists for denormalization only — runtime does not depend on it. |

---

### Analytics — `/api/analytics` (protect, NO Gmail gate)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/spending/:userId` | **Categorization page.** Returns **403** if `:userId` ≠ authenticated user. `data`: `{ summary: { totalSpent, savingsEstimate, highestExpense, topTag }, breakdown: [{ name, value, percentage }], trackingStartDate?, monthLabel? }`. Current **UTC month**; rows are **linked**, **`is_hidden=false`**, **`date >=`** tracking start (same window as dashboard). Spending grouped by **transaction tags** (equal split across tags on a row); untagged expenses roll into **Uncategorized**. |
| GET | `/category-summary` | Legacy category-based aggregate (optional consumers). |
| GET | `/category-chart` | Legacy donut data by category. |
| GET | `/monthly-comparison` | Legacy MoM by category. |
| GET | `/tag-insights` | Legacy tag rollups. |
| GET | `/ai-insights` | Legacy rule-based insights. |

---

### Categorization — `/api/categorization` (protect, NO Gmail gate)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/:userId/summary` | **403** if `:userId` ≠ auth user. Query `?timeframe=currentMonth` (default) or `allTime`. Returns `uncategorizedCount`, `categories` (name, totalSpent expense-only, monthlyLimit from `category_budgets`, budgetId), `grandTotalExpenses`, `timeframe`. |
| GET | `/:userId/transactions/:category` | Same `timeframe` query. URL-encoded `category` label; returns `transactions`, `category`, `timeframe`. |
| POST | `/:userId/budget` | Body `{ category_name, monthly_limit }` (limit ≥ 0). Upserts `category_budgets` for the user. |

---

### Net Worth — `/api/networth` (protect, NO Gmail gate)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | `{ netWorth, accountCount }` — live SUM of current_balance |
| GET | `/history` | `{ points: [{date, label, value}] }` — from `?from` to `?to` |

---

### Transactions — `/api/transactions` (protect + requireGmailConnected)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List (paginated, filtered). `search` matches `description`, `category`, `payee`, and **`tags::text`** (substring over serialized tag array). |
| POST | `/` | Create manual transaction; triggers `matchRecurring` |
| PUT | `/:id` | Update; setting `account_id` links the transaction + adjusts account balance + snapshots net worth |
| DELETE | `/:id` | Delete (only if `is_manual=true`) |
| GET | `/summary` | `{ total_income, total_expense, balance }` + linked/unlinked counts |
| GET | `/monthly-net` | `{ points: [{monthKey, label, value}] }` — month-by-month net |
| GET | `/categories` | Category breakdown |
| GET | `/groups` | List groups |
| POST | `/groups` | Create group |
| DELETE | `/groups/:id` | Delete group (nullifies `group_id` on transactions) |
| GET | `/:id/splits` | Get splits |
| POST | `/:id/splits` | Create/replace splits (sum must equal parent amount) |

**GET `/` query params:** `type`, `category`, `search` (ilike on category/tags/payee), `from`, `to`, `is_bookmarked`, `is_hidden`, `has_notes`, `has_receipt`, `tags`, `payee`, `group_id`, `page`, `limit` (max 100)

---

### Bills — `/api/bills` (protect + requireGmailConnected)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/` | Create recurring bill + initial log. Body must include **exactly one** of `linked_transaction_id` (from-transaction) or `account_id` (manual bill). |
| GET | `/` | List bills (`?status=`). `is_overdue` is computed only for **`active`** rows with `next_due_date` before today (paused/stopped are never flagged overdue). |
| GET | `/calendar` | Monthly calendar (`?month=YYYY-MM`) |
| PUT | `/:id` | Update bill (partial) |
| PUT | `/:id/status` | Update `status` only (`active` / `paused` / `stopped`) |
| POST | `/:id/pay` | Mark paid: inserts a manual **`transactions`** expense (unless `transaction_id` links an existing txn), runs **`adjustBalance`** + **`takeSnapshot`**, writes **`bill_logs`** with `transaction_id`, advances **`next_due_date`**. Requires a resolvable **`account_id`** on the bill or on the linked source transaction. |
| GET | `/:id/logs` | Payment history |

---

### Gmail — `/api/gmail`

| Method | Path | Middleware | Description |
|--------|------|-----------|-------------|
| GET | `/connect` | protect | Get OAuth URL (HMAC-signed state) |
| GET | `/callback` | — | Complete OAuth → store tokens → redirect |
| GET | `/status` | protect | Connection status |
| POST | `/disconnect` | protect | Clear tokens |
| POST | `/sync-now` | protect | Manual sync trigger |

---

### Health — `GET /api/health`
Returns `{ success, version: "2.0.0", timestamp }`

---

## 5. Key Business Logic

### Account Balance Flow
```
PUT /transactions/:id { account_id }
  → transactionController.updateTransaction
    → accountService.adjustBalance(accountId, ±delta)
      → updates bank_accounts.current_balance
    → networthService.takeSnapshot(userId)
      → UPSERT networth_history (one row per user per day)
```

Bill pay (`POST /api/bills/:id/pay`) follows the same balance + snapshot path when it creates a new expense row for the payment.

### Net Worth Snapshot Triggers
- Account **created** → `takeSnapshot`
- Account **deactivated** → `takeSnapshot`
- Transaction **linked to account** (account_id set) → `takeSnapshot`

### Linked vs Unlinked Transactions
- `account_id = null` → **Unlinked** (email-synced transactions start unlinked)
- `account_id` set → **Linked** (full enrichment available: tags, groups, splits)

### Gmail Email Sync (`emailSyncJob`)
- Runs every **10 min** (first run 15s after startup)
- 3 concurrent workers, overlap prevention flag
- Queries users where `gmail_connected=true AND gmail_refresh_token_encrypted IS NOT NULL`
- Gmail search: `(debited OR credited OR spent OR transaction OR upi OR card) after:{timestamp} -category:promotions -label:spam`
- Initial lookback: **90 days** when `gmail_last_sync` is null
- Parsing: regex first → Gemini 2.0 Flash fallback
- Dedupe: unique index on `email_id`
- Parsed transactions: `source='email'`, `is_manual=false`, `account_id=null` (unlinked by default)

### Bills Auto-Detection (`billMatcher`)
- Triggered after manual transaction create and email transaction insert
- Matches by merchant_name (case-insensitive), tag, and amount (±20% tolerance for variable)
- On match: inserts `bill_logs { status: 'paid' }`, advances `next_due_date`

---

## 6. Middleware Stack

```
Global (all /api/*):
  helmet → cors → express.json(1mb) → morgan → generalLimiter(100/15min)

Per-route:
  authLimiter(15/15min) — auth endpoints only
  protect           — JWT via supabase.auth.getUser → sets req.user
  requireGmailConnected — checks users.gmail_connected (bypass: dev@spendflow.local)
  validate(schema)  — Zod validation on req.body

Error:
  notFound → 404
  errorHandler → Winston log + { success: false, message }
```

---

## 7. Response Format

```json
{ "success": true, "message": "...", "data": { ... } }
{ "success": false, "message": "...", "error": { ... } }
```

---

## 8. Security

- **RLS** on all tables — users access only their own rows
- **Service role** key used server-side for admin ops
- **AES-256-GCM** for Gmail tokens at rest
- **HMAC-SHA256** signed state for Gmail OAuth CSRF
- **JWT** validated on every protected request via Supabase Auth
- Gmail tokens never exposed to frontend responses

---

## 9. Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `PORT` | No (5000) | Listen port |
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Bypass RLS for admin ops |
| `CLIENT_URL` | Yes | CORS origin + OAuth redirects |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth |
| `GOOGLE_AUTH_REDIRECT_URI` | Yes | Frontend callback (`{CLIENT_URL}/auth/callback`) |
| `GOOGLE_OAUTH_REDIRECT_URI` | Yes | Backend Gmail callback |
| `TOKEN_ENCRYPTION_KEY` | Yes | 256-bit hex for AES-256-GCM |
| `GEMINI_API_KEY` | No | Enables Gemini AI parsing fallback |
