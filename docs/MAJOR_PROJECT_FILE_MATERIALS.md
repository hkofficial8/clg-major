# SpendFlow — Major project file materials

> For academic / portfolio documentation. **Product:** SpendFlow — personal finance web app. **Stack:** React 19, Vite, Tailwind v4, React Router 7, Recharts, Axios, Context API; Node.js + Express; PostgreSQL (Supabase); Supabase Auth; Gmail API; optional Gemini for email parsing (see `server/server.md`).

**Repository URL:** *(add your GitHub/GitLab link or “private”).*

---

## Chapter 1–2 — Problem & context

### Problem formulation

Users combine **manual bank balances**, **transaction lines** (typed or imported), and **email alerts**. SpendFlow unifies **dashboard net worth**, a **searchable ledger**, **broad categories + tags + budgets**, **recurring bills**, optional **Gmail sync** (unlinked rows until assigned to an account), and an **AI Sight** summary surface—behind a **JWT-authenticated REST API** and a **relational schema** with RLS on Supabase.

### Competitors (brief)

| Product | Limitation vs this project |
|---------|------------------------------|
| Mint (historical) | Discontinued; not a maintainable reference implementation. |
| YNAB | Subscription; different model than Gmail-parse + manual **link** workflow. |
| Monarch / wealth dashboards | Often US-centric; less suited to “student-built” full-stack narrative. |
| India mobile trackers (e.g. Walnut-class) | Closed apps; this repo documents **open** architecture. |
| Spreadsheets | No enforced **multi-tenant auth** or **IDOR** guards on shared APIs. |

---

## Chapter 3 — System design

### Architecture (conceptual)

- **Browser:** React SPA → **`client/src/api/client.js`** attaches `Authorization: Bearer`.
- **API:** Express **`/api/*`** → **`middlewares/authMiddleware.js`** (`supabase.auth.getUser`) → controllers → **`supabaseAdmin`** queries filtered by **`req.user.id`**.
- **DB:** Supabase Postgres; migrations in **`supabase/migrations/`**.
- **Integrations:** Gmail (`googleapis`), encrypted tokens **`server/utils/crypto.js`** (AES-256-GCM).

### Documentation consistency

- **`server/backend_CONTEXT.md`:** bills API = **`protect`** only (no Gmail middleware).
- **`server/routes/transactionRoutes.js`:** **`protect`** + **`requireGmailConnected`** on the whole transaction router.
- **`client/src/App.jsx`:** **`/bills`** wrapped in **`GmailRequiredRoute`** (UI gate may differ from API).

### Database (table list)

`users`, `bank_accounts`, `transactions` (`account_id` nullable = unlinked), `category_budgets`, `transaction_groups`, `transaction_splits`, `recurring_transactions`, `bill_logs`, `networth_history` — columns in **`server/server.md` §3**.

**Categories:** stored on **`transactions.category`**; budgets in **`category_budgets`**.

### Admin demo bank rows (optional feature)

For **`is_admin`** users (see **`server/utils/adminUser.js`**, e.g. `dev@spendflow.local`), **`server/lib/adminDummyBankAccounts.js`** defines read-only **`is_demo`** accounts merged in **`accountController.getAccounts`**. Client uses **`client/src/lib/accountsExcludingDemo.js`** in link/create/bill pickers.

---

## Chapter 4 — Implementation pointers

### Essential files (no full code here)

| Area | Files |
|------|--------|
| Routes (client) | `client/src/App.jsx`, `client/src/routes/*.jsx` |
| API client | `client/src/api/client.js`, `client/src/api/*.js` |
| Ledger state | `client/src/context/TransactionContext.jsx` |
| Ledger UI | `client/src/pages/TransactionsPage.jsx`, `components/transactions/*` |
| Categorization UI | `client/src/pages/AnalyticsPage.jsx`, `components/categorization/CategorySpendDrawer.jsx` |
| Dashboard | `client/src/pages/DashboardPage.jsx`, `components/dashboard/*` |
| Auth (server) | `server/middlewares/authMiddleware.js`, `server/services/authService.js` |
| Transactions API | `server/controllers/transactionController.js`, `server/services/transactionService.js` |
| Categorization API | `server/controllers/categorizationController.js`, `server/services/categorizationService.js`, `server/lib/categoryReporting.js` |
| Gmail job | `server/jobs/emailSyncJob.js`, `server/services/gmailService.js`, `server/services/parserService.js` |

### Patterns worth describing in prose

- **Reducer** in `TransactionContext.jsx` for list, merge-by-id, optimistic update.
- **`TransactionsPage.jsx`:** in-memory filter (linked / unlinked / search / uncategorized) + slice pagination; server **`GET /transactions`** supports `search`, `page`, `limit`.
- **Tailwind:** responsive shell in `DashboardPage.jsx` (`min-h-screen`, `xl:grid-cols-[1.55fr_1fr]`); alert + chart container in `AnalyticsPage.jsx`.

---

## Chapter 5 — Security & testing

- **JWT:** Verified server-side; **never** trust body `user_id` for authorization.
- **IDOR:** e.g. **`categorizationController.js`** — `:userId` must equal **`req.user.id`**.
- **Gmail tokens:** encrypted at rest; **`TOKEN_ENCRYPTION_KEY`**.
- **HTTP:** Helmet, CORS, **`express-rate-limit`** (`server/middlewares/rateLimiter.js`).
- **Tests:** `server/tests/analytics-spending-guard.test.mjs` (`node:test`); client ESLint only unless you add Vitest.

---

## Chapter 6 — Figures / screenshots

Capture from a running build: `/dashboard`, `/transactions`, `/analytics`, `/bills`, `/sight`, `/onboarding`, `/settings`. Caption template: *“Figure X: SpendFlow \<screen\>; data anonymized.”*

---

## Quick dependency reference

- **Client:** `react`, `react-router-dom`, `axios`, `recharts`, `tailwindcss`, `vite` — see `client/package.json`.
- **Server:** `express`, `@supabase/supabase-js`, `googleapis`, `zod`, `helmet`, `cors`, `express-rate-limit`, `winston`, `morgan` — see `server/package.json`.

---

*See also **`docs/RESEARCH_PAPER_CONTEXT.md`** (deeper technical narrative) and **`docs/PROJECT_STRUCTURE.md`** / **`docs/FULL_FILE_LISTINGS.md`**.*
