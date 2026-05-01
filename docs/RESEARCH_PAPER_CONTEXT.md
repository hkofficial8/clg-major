# SpendFlow — Research paper context

> **Audience:** Downstream LLM or author drafting an academic / technical paper.  
> **Tone:** Objective, technical. **No source code** — file names, behaviors, and architectural patterns only.  
> **Canonical references:** `server/server.md` (API + schema), `server/backend_CONTEXT.md` (concise deltas), `docs/PROJECT_STRUCTURE.md`, `docs/FULL_FILE_LISTINGS.md`.

---

## 1. Project overview & objectives

### 1.1 What SpendFlow is

**SpendFlow** is a **full-stack personal finance web application**. An authenticated user can:

- Onboard **bank accounts** (manual), view **net worth** and history.
- Maintain a **transaction ledger** (**manual** rows and **email-sourced** rows when Gmail is connected).
- **Link** email-derived rows to a bank account (`transactions.account_id`), enabling full enrichment (tags, groups, splits) and consistent reporting.
- Use a **categorization** surface (route **`/analytics`** on the client) with **broad categories**, **tags**, **per-category budgets** (`category_budgets`), and alerts for **uncategorized linked** spend.
- Track **recurring bills** with tabs, calendar UI, and payment logs.
- Use **AI Sight** (`/sight`) for aggregated, query-driven “insight” style summaries.

### 1.2 Problem space

The system addresses **data fragmentation** (balances vs email vs user notes), **multi-tenant isolation** (financial data must never leak across users), and **progressive enrichment** (imported rows start **unlinked** until the user assigns an account—explicit state machine vs implicit auto-posting).

### 1.3 Engineering objectives

- **Secure defaults:** JWT validation on every protected route; user id from token, not from untrusted client fields.
- **Auditable architecture:** REST boundaries, Zod validation, documented schema, migrations under `supabase/migrations/`.
- **Operational realism:** background Gmail sync, rate limits, structured logging, encrypted OAuth secrets at rest.

---

## 2. System architecture

### 2.1 Three-tier separation

| Tier | Technology | Responsibility |
|------|-------------|----------------|
| **Presentation** | React 19, Vite, Tailwind CSS v4, React Router 7 | Routing, layout, forms, charts (Recharts), client-side filtering where used, **route guards** (`ProtectedRoute`, `OnboardingRoute`, `GmailRequiredRoute`). |
| **Application** | Node.js, Express | **REST** JSON under `/api/*`; middleware; controllers; services; jobs. |
| **Data & identity** | Supabase (PostgreSQL + Auth) | Persistence; **JWT** issuance; **RLS** on tables. Server uses **service role** client for privileged operations while scoping queries by **`req.user.id`** — document the **RLS + service role** tension in a paper. |

### 2.2 Server layering

- **`server/app.js`** — Helmet, CORS, JSON body, Morgan, global rate limiter; mounts route modules.
- **`server/server.js`** — Listens for HTTP; starts **`server/jobs/emailSyncJob.js`**.
- **`server/config/db.js`** — **Two** Supabase clients: **anon** (auth flows) and **admin / service role** (bypasses RLS; must stay server-only).
- **`routes/`** → **`controllers/`** → **`services/`**; **`validators/`** (Zod) + **`middlewares/validateMiddleware.js`**.

### 2.3 Client layering

- **`client/src/pages/*`** — screen-level composition.
- **`client/src/components/*`** — feature folders (`dashboard`, `transactions`, `bills`, `categorization`, `analytics`, `auth`, `gmail`).
- **`client/src/api/*`** — thin wrappers over HTTP; shared Axios instance **`client/src/api/client.js`** (base URL, Bearer header, **401 → clear session**).
- **`client/src/context/*`** — **`TransactionContext.jsx`**, **`BillContext.jsx`** (including **admin static** bill fixtures when `is_admin` from `/me`).

### 2.4 Database & migrations

Schema tables and columns: **`server/server.md` §3**. Versioned SQL: **`supabase/migrations/`**; ad-hoc operator scripts: **`supabase/sql/`**.

---

## 3. Core features & modules

### 3.1 Authentication & session

- **Server:** `authRoutes.js`, `authController.js`, `authService.js` — register, login, phone OTP paths, Google OAuth bridge, password flows (see **`server.md` §4**).
- **Client:** `LoginPage.jsx`, `RegisterPage.jsx`, `AuthCallbackPage.jsx`; session keys in **`client/src/lib/tokenStorage.js`**.

### 3.2 Onboarding & route guards

- **`OnboardingPage.jsx`** creates first account via **`accountApi.js`**.
- **`OnboardingRoute.jsx`** calls **`GET /api/accounts/onboarding-status`**; redirects to **`/onboarding`** if no accounts — **except** admin users may be treated as having completed onboarding when demo accounts apply (see **`accountController.getOnboardingStatus`** and **`isAdminUser`**).

### 3.3 Dashboard

- **Client:** `DashboardPage.jsx`, `NetWorthWidget.jsx`, `TransactionsPanel.jsx`, `AccountCards.jsx`, account modals.
- **Server:** `dashboardRoutes.js`, `dashboardController.js`, `dashboardService.js` — recent **linked** transactions, financial window from earliest active account (UTC), optional `users.financial_start_date` migration.

### 3.4 Transaction ledger

- **Client:** `TransactionsPage.jsx` + **`TransactionProvider`** — filters (all / linked / unlinked), debounced search, pagination slice, **`LinkTransactionDrawer.jsx`**, **`TransactionDetail.jsx`**, **`AddTransactionModal.jsx`**.
- **Server:** `transactionRoutes.js` (note **Gmail middleware** on entire router), `transactionController.js`, `transactionService.js` — list with **`search`** (`ilike` on description, category, payee, **`tags::text`**), **link** endpoint adjusts **`bank_accounts.current_balance`** and triggers **net worth snapshot**.

### 3.5 Categorization vs legacy analytics

- **Categorization API:** `categorizationRoutes.js`, `categorizationController.js`, **`categorizationService.js`** — summary by timeframe (`currentMonth` / `allTime`), transactions per category, **budget upsert**. Uses **`server/lib/categoryReporting.js`** for canonical category names and uncategorized rules.
- **Legacy analytics API:** `analyticsRoutes.js`, `analyticsService.js` — spending by tags, MoM, rule-based “insights” (separate from Sight).

### 3.6 Bills

- **Client:** `BillsPage.jsx`, **`BillContext.jsx`**, bill components; **admin** mode uses in-memory fixtures from **`billContextUtils.js`**.
- **Server:** `billRoutes.js`, `billController.js`, **`billMatcher.js`** — auto-match on new transactions (merchant / tag / amount tolerance per **`server.md`**).

### 3.7 Gmail

- **OAuth:** `gmailRoutes.js`, related **`authService.js`** flows; tokens encrypted **`utils/crypto.js`**.
- **Sync:** **`jobs/emailSyncJob.js`** — interval (e.g. 10 min), overlap guard; **`gmailService.js`** — query, fetch, handoff to **`parserService.js`** (regex-first; **Gemini** fallback per **`server.md`**).

### 3.8 AI Sight

- **Client:** `SightDashboard.jsx`, `sightApi.js`.
- **Server:** `sightRoutes.js`, `sightController.js`, **`sightDashboardService.js`**, **`sightInsightService.js`** — aggregates for dashboard cards / copy.

### 3.9 Admin demo bank accounts

- **`server/lib/adminDummyBankAccounts.js`** — non-persisted **`is_demo`** rows merged for **`isAdminUser`** in **`accountController.getAccounts`**.
- **`client/src/lib/accountsExcludingDemo.js`** — strips demo rows from **link / quick-add / bill manual account** pickers so Postgres FK paths are never violated.

---

## 4. Technical stack & libraries

### Frontend (`client/package.json`)

React 19, Vite, Tailwind v4 (`@tailwindcss/vite`), React Router 7, Axios, Recharts, `date-fns` where used, ESLint.

### Backend (`server/package.json`)

Express, `@supabase/supabase-js`, `googleapis`, `zod`, `helmet`, `cors`, `express-rate-limit`, `winston`, `morgan`, `dotenv`, `pg` (available; primary access via Supabase client).

### Platform

Supabase **PostgreSQL** + **Auth**; optional **Gemini** for parsing (documented in **`server.md`**).

---

## 5. Data flow & security

### 5.1 Authenticated request path

1. Client stores access token (`tokenStorage.js`).
2. Axios adds **`Authorization: Bearer`** (`client.js`).
3. **`protect`** validates JWT with **`supabase.auth.getUser`**, sets **`req.user`** (`authMiddleware.js`).
4. Controllers use **`req.user.id`**; categorization-style routes assert **URL `:userId` === `req.user.id`** (403 on mismatch).

### 5.2 Gmail gate (server)

**`transactionRoutes.js`** applies **`requireGmailConnected`** after **`protect`** for **all** transaction endpoints — strong coupling between “Gmail connected” and “ledger API usable” (discuss trade-offs in a paper).

**`billRoutes.js`:** **`protect`** only per **`backend_CONTEXT.md`** (verify `server/routes/billRoutes.js` at paper time).

### 5.3 Gmail gate (client)

**`App.jsx`** nests **`/bills`** under **`GmailRequiredRoute.jsx`** — UI policy can differ from API policy.

### 5.4 Sensitive data

- **Gmail refresh/access tokens:** AES-256-GCM in **`crypto.js`**, stored on **`users`** table (column names in **`server.md`**).
- **Service role key:** server environment only; never shipped to the browser.

### 5.5 Abuse mitigation

- **`generalLimiter`** on API; **`authLimiter`** on auth routes (`rateLimiter.js`).

### 5.6 Automated IDOR regression

- **`server/tests/analytics-spending-guard.test.mjs`** — `node:test`; documents expected behavior for user-id mismatch on an analytics spending route.

---

## 6. Unique technical implementations

1. **Email sync job** — timer-driven cycle, single-flight flag, per-user sync results aggregated in logs (`emailSyncJob.js`, `gmailService.js`).
2. **Parser pipeline** — INR-centric regexes and keyword **expense vs income** inference in **`parserService.js`**; generative fallback when configured.
3. **Dedupe** — unique **`email_id`** on **`transactions`** (see **`server.md`**).
4. **Bill matcher** — heuristics after insert/create paths (`billMatcher.js`).
5. **Categorization aggregation** — capped row reads, UTC month window, **linked-only** uncategorized semantics (`categorizationService.js` + **`categoryReporting.js`**).
6. **Net worth snapshots** — UPSERT daily history on account lifecycle and transaction link events (`networthService.js`, **`server.md` §5**).
7. **Client ledger** — hybrid server pagination + client filter/slice (`TransactionsPage.jsx`) — discuss consistency at scale.
8. **Admin fixtures** — static bills in **`BillContext`**; demo bank list merged on server for admin emails.

---

## 7. Testing & limitations

- **Server:** minimal **`node:test`** suite; no broad integration suite in-repo.
- **Client:** ESLint; no default Vitest/Jest E2E.
- **Papers** may propose Playwright/Cypress and contract tests for **link**, **bill pay**, and **Gmail token refresh** paths.

---

## 8. Suggested research angles

1. Hybrid ingestion: **manual + email + explicit link** vs bank aggregators.
2. Threat model: JWT in **localStorage** (XSS), service role key custody, RLS as defense-in-depth.
3. **Policy alignment:** transaction router Gmail gate vs bills API vs client **`GmailRequiredRoute`**.
4. Parser evaluation: regex vs LLM cost/latency/error rate (empirical study design).
5. Indian retail context: INR formatting (`formatInr.js`, Sight services), bank keyword lists in parser.

---

## 9. Appendix — file index by concern

| Concern | Primary paths |
|---------|----------------|
| Express shell | `server/app.js`, `server/server.js` |
| Auth middleware | `server/middlewares/authMiddleware.js` |
| Gmail gate | `server/middlewares/gmailGateMiddleware.js` |
| Accounts | `server/controllers/accountController.js`, `server/services/accountService.js` |
| Transactions | `server/controllers/transactionController.js`, `server/services/transactionService.js` |
| Categorization | `server/services/categorizationService.js`, `server/lib/categoryReporting.js` |
| Bills | `server/controllers/billController.js`, `server/services/billMatcher.js` |
| Gmail | `server/services/gmailService.js`, `server/jobs/emailSyncJob.js` |
| Sight | `server/services/sightDashboardService.js`, `server/services/sightInsightService.js` |
| Admin | `server/utils/adminUser.js`, `server/lib/adminDummyBankAccounts.js` |
| Client routing | `client/src/App.jsx` |
| Ledger UI | `client/src/pages/TransactionsPage.jsx`, `client/src/context/TransactionContext.jsx` |

---

*Regenerate or diff against `package.json` and route files before final submission; APIs evolve.*
