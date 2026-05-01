# SpendFlow — Frontend Context

> Last updated: 2026-04-26

---

## 1. Tech Stack

| Layer | Technology |
|-------|------------|
| UI | React 19 |
| Bundler | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing | react-router-dom 7 |
| HTTP | Axios |
| Charts | Recharts |
| State | React Context + useReducer |

---

## 2. Folder Structure

```
client/src/
├── App.jsx                      # Route definitions
├── index.css                    # Tailwind + global theme + custom animations
├── main.jsx                     # Entry: StrictMode + BrowserRouter
├── api/
│   ├── client.js                # Axios instance (baseURL, auth interceptor)
│   ├── authApi.js               # Auth endpoints
│   ├── accountApi.js            # Bank account CRUD + onboarding-status
│   ├── dashboardApi.js          # Profile, accounts, net worth, history, dashboard recent transactions
│   ├── transactionApi.js        # Transaction CRUD + groups + splits + linkTransaction
│   ├── billsApi.js              # Bills CRUD + calendar + logs
│   ├── gmailApi.js              # Gmail connect/status/sync
│   ├── analyticsApi.js          # Legacy /api/analytics/* (category summary, spending by tags, etc.)
│   └── categorizationApi.js     # /api/categorization/:userId — summary, category txns, budgets
├── lib/
│   ├── tokenStorage.js          # localStorage session
│   ├── errorMessage.js          # getErrorMessage(err, fallback)
│   ├── gmailGate.js             # canAccessFinancialData(user), DEV_BYPASS_EMAIL
│   ├── finance.js               # formatCurrency, formatCompactCurrency, formatTxnDate
│   ├── formatInr.js             # formatInr (INR display helper)
│   ├── billStatus.js            # getBillDisplayStatus, getKpiMetrics
│   ├── transactionIcons.js      # getTransactionIcon(category|payee) → emoji
│   └── broadCategories.js       # BROAD_CATEGORIES[] for selects (Food, Bills, …, Uncategorized)
├── context/
│   ├── TransactionContext.jsx   # Transaction state — see §6
│   ├── BillContext.jsx          # Bills state — see §7
│   └── billContextUtils.js
├── routes/
│   ├── ProtectedRoute.jsx
│   ├── OnboardingRoute.jsx
│   └── GmailRequiredRoute.jsx
├── pages/
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── AuthCallbackPage.jsx
│   ├── OnboardingPage.jsx
│   ├── DashboardPage.jsx
│   ├── TransactionsPage.jsx     # Ledger Explorer
│   ├── AnalyticsPage.jsx        # Categorization dashboard (route /analytics; sidebar "Categorization")
│   ├── BillsPage.jsx
│   └── SettingsPage.jsx
└── components/
    ├── auth/
    ├── gmail/
    ├── dashboard/               # Sidebar, TopBar, NetWorthWidget, AccountCards, TransactionsPanel, modals
    ├── transactions/            # Ledger + detail + add modal — see §5
    ├── categorization/          # CategorySpendDrawer (right drawer: budget + txn list + tag chips)
    ├── analytics/               # Legacy pie/summary widgets (not used by main /analytics page currently)
    └── bills/
```

---

## 3. Routes (App.jsx)

| Path | Component | Guard | Notes |
|------|-----------|-------|-------|
| `/` | Navigate | — | → /dashboard if session, else /login |
| `/login` | LoginPage | — | |
| `/register` | RegisterPage | — | |
| `/auth/callback` | AuthCallbackPage | — | |
| `/onboarding` | OnboardingPage | ProtectedRoute | |
| `/settings` | SettingsPage | ProtectedRoute | |
| `/dashboard` | DashboardPage | ProtectedRoute → OnboardingRoute | |
| `/transactions` | TransactionsPage | ProtectedRoute → OnboardingRoute | Ledger Explorer |
| `/analytics` | AnalyticsPage | ProtectedRoute → OnboardingRoute | **Categorization UI** (not Gmail-gated) |
| `/bills` | BillsPage | ProtectedRoute | Bills are no longer Gmail-gated |

**Sidebar (`Sidebar.jsx`):** "Categorization" → `/analytics`. "AI Sight" → `/sight`.

---

## 4. Dashboard (`components/dashboard/`)

| Component | Purpose |
|-----------|---------|
| `Sidebar`, `TopBar` | Shared shell for dashboard, transactions, analytics |
| `NetWorthWidget`, `AccountCards`, `TransactionsPanel` | Dashboard home |
| `AddAccountModal`, `EditAccountModal`, `AdjustBalanceModal` | Account CRUD |
| `TransactionsPanel` | Recent txns + Quick Add → opens `AddTransactionModal` |

The dashboard initializes its Net Worth graph based only on manually added bank accounts. Email-synced transactions are hidden until linked. 

---

## 5. Transactions (`components/transactions/`)

### Ledger Explorer (`TransactionsPage`)

| Component | Key props | Purpose |
|-----------|-----------|---------|
| `LedgerHeader` | `activeFilter`, `onFilterChange`, `searchValue`, `onSearchChange`, `gmailActive`, `onQuickAdd` | ALL / LINKED / UNLINKED + search + Quick add |
| `LedgerSummary` | (internal) | Linked / unlinked counts |
| `LedgerTable` | `transactions`, `loading`, `onSelect` | Table + row select |
| `LedgerSidebar` | stats / detail region | Context panel |
| `LinkTransactionDrawer` | `txn`, `accounts`, `onLink`, `onClose`, `onRequestAddAccount` | Link unlinked txn to account |
| `TransactionDetail` | `onClose`, `accounts` | Full detail for **linked** txns: **Broad category** `<select>`, **CustomTagsEditor**, group, notes, receipt, splits, bookmark/hide |
| `AddTransactionModal` | `open`, `onClose`, `accounts`, `contextAddTxn`, `onRequestAddAccount` | Quick add: broad category `<select>`, **CustomTagsEditor** for tags |
| `CustomTagsEditor` | `selected`, `onChange`, `disabled?` | Free-form tags only (no preset chip grid) |

**Classification model**

- **`transactions.category`** — broad label (dropdown from `BROAD_CATEGORIES` + any legacy value still in data).
- **`transactions.tags`** — JSON array of custom strings; transaction search API `search` includes `tags::text` on the server.
- **Linked vs Unlinked**: Only linked transactions can be enriched (tags, groups, notes). Unlinked transactions (synced via Gmail) must be manually assigned to an account via `LinkTransactionDrawer`.

---

## 6. Categorization page (`pages/AnalyticsPage.jsx`, path `/analytics`)

- **Data:** `fetchCategorizationSummary(userId, timeframe)` — `timeframe` `currentMonth` | `allTime`.
- **UI:** Timeframe toggle, **Quick add** (`AddTransactionModal` + `createTransaction` + `AddAccountModal`), uncategorized **alert** if `uncategorizedCount > 0`, **Recharts `BarChart`** by category spend, **category cards** grid.
- **Drawer:** `CategorySpendDrawer` — category title, monthly limit input + Save (`saveCategoryBudget`), progress bar (warn >80%, red >100% vs limit), transaction list with **tag chips**.
- **Gmail:** Page and `/api/categorization` do **not** require Gmail.

---

## 7. TransactionContext

**State:** `transactions`, `pagination`, `groups`, `selectedTxnId`, `filters`, `loading`, `error`

**Actions:** `loadTransactions`, `loadGroups`, `selectTransaction`, `applyFilters`, `addTxn`, `updateTxn`, `deleteTxn`, `addGroup`, `removeGroup`

**Derived:** `selectedTxn`

---

## 8. BillContext

Manages recurring bills and bill logs. 
- API-backed bill creation no longer relies on static fixtures.
- Bills are assigned to `account_id` either virtually through `linked_transaction_id` or manually at pay time.

---

## 9. API Layer (summary)

| Module | Endpoints / notes |
|--------|-------------------|
| `categorizationApi.js` | `GET /categorization/:userId/summary?timeframe=`, `GET .../transactions/:category?timeframe=`, `POST .../budget` |
| `analyticsApi.js` | Legacy analytics (`/analytics/spending/:userId`, category-summary, etc.) |
| `transactionApi.js` | CRUD, groups, splits; list `search` matches description, category, payee, **serialized tags** |
| `billsApi.js` | CRUD for bills; endpoints are no longer Gmail-gated. |
| `dashboardApi.js`, `accountApi.js`, `authApi.js`, `gmailApi.js` | Unchanged patterns |

---

## 10. Global Styles (`index.css`)

Dark theme, table utilities, animations (`animate-fade-in`, `animate-slide-up`, …). Net worth widgets use "Net Worth" naming.

---

## 11. Design / product rules

- **Linked** = `account_id` set. **Unlinked** = `account_id` null → `TransactionDetail` shows link prompt instead of full detail.
- **OnboardingRoute** for dashboard, transactions, analytics — need ≥1 bank account.
- **Bills** are manually entered and do not require Gmail connection.
- Categorization **summary** uses **expense totals** per `category`; uncategorized **count** includes all transaction types with empty/Uncategorized category (server `categorizationService`).
