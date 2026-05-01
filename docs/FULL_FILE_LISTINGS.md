# SpendFlow — Full file listings

Paths use **forward slashes**, relative to each root: **`client/src/`**, **`server/`**, **`supabase/`**.

---

## `client/src/` (87 files)

```
api/accountApi.js
api/analyticsApi.js
api/authApi.js
api/billsApi.js
api/categorizationApi.js
api/client.js
api/dashboardApi.js
api/gmailApi.js
api/sightApi.js
api/transactionApi.js
App.css
App.jsx
assets/hero.png
assets/react.svg
assets/vite.svg
components/analytics/AiInsightCards.jsx
components/analytics/AnalyticsSummaryCards.jsx
components/analytics/CategoryBreakdownPanel.jsx
components/analytics/CategoryDonut.jsx
components/analytics/MonthlyComparison.jsx
components/analytics/TagInsightsSection.jsx
components/auth/AuthGoogleButton.jsx
components/auth/AuthInput.jsx
components/auth/AuthLayout.jsx
components/auth/AuthMessage.jsx
components/auth/AuthSubmitButton.jsx
components/bills/AddBillModal.jsx
components/bills/BillCard.jsx
components/bills/BillDrawer.jsx
components/bills/BillsCalendar.jsx
components/bills/BillsOverviewPopup.jsx
components/categorization/CategorySpendDrawer.jsx
components/dashboard/AccountActionMenu.jsx
components/dashboard/AccountCards.jsx
components/dashboard/AddAccountModal.jsx
components/dashboard/AdjustBalanceModal.jsx
components/dashboard/CashflowPanel.jsx
components/dashboard/EditAccountModal.jsx
components/dashboard/NetWorthWidget.css
components/dashboard/NetWorthWidget.jsx
components/dashboard/Sidebar.jsx
components/dashboard/TopBar.jsx
components/dashboard/TransactionsPanel.jsx
components/gmail/GmailConnectScreen.jsx
components/transactions/AddTransactionModal.jsx
components/transactions/CustomTagsEditor.jsx
components/transactions/FilterPanel.jsx
components/transactions/GroupSelector.jsx
components/transactions/LedgerHeader.jsx
components/transactions/LedgerSidebar.jsx
components/transactions/LedgerSummary.jsx
components/transactions/LedgerTable.jsx
components/transactions/LinkTransactionDrawer.jsx
components/transactions/SplitTransaction.jsx
components/transactions/TagSelector.jsx
components/transactions/TransactionDetail.jsx
components/transactions/TransactionIcon.jsx
components/transactions/TransactionItem.jsx
components/transactions/TransactionList.jsx
context/BillContext.jsx
context/billContextUtils.js
context/TransactionContext.jsx
index.css
lib/accountsExcludingDemo.js
lib/billStatus.js
lib/broadCategories.js
lib/categoryCanonical.js
lib/errorMessage.js
lib/finance.js
lib/formatInr.js
lib/gmailGate.js
lib/tokenStorage.js
lib/transactionIcons.js
main.jsx
pages/AnalyticsPage.jsx
pages/AuthCallbackPage.jsx
pages/BillsPage.jsx
pages/DashboardPage.jsx
pages/LoginPage.jsx
pages/OnboardingPage.jsx
pages/RegisterPage.jsx
pages/SettingsPage.jsx
pages/SightDashboard.jsx
pages/TransactionsPage.jsx
routes/GmailRequiredRoute.jsx
routes/OnboardingRoute.jsx
routes/ProtectedRoute.jsx
```

---

## `server/` application files (67 files)

*Excluded: `node_modules/`, `.agents/`, `logs/*.log`, `.env`.*

```
.env.example
.gitignore
app.js
backend_CONTEXT.md
CHANGELOG.md
config/db.js
constants/broadCategories.js
controllers/accountController.js
controllers/analyticsController.js
controllers/authController.js
controllers/billController.js
controllers/categorizationController.js
controllers/dashboardController.js
controllers/groupController.js
controllers/networthController.js
controllers/sightController.js
controllers/splitController.js
controllers/transactionController.js
jobs/emailSyncJob.js
lib/adminDummyBankAccounts.js
lib/categoryReporting.js
logs/.gitkeep
middlewares/authMiddleware.js
middlewares/errorMiddleware.js
middlewares/gmailGateMiddleware.js
middlewares/rateLimiter.js
middlewares/validateMiddleware.js
package.json
package-lock.json
routes/accountRoutes.js
routes/analyticsRoutes.js
routes/authRoutes.js
routes/billRoutes.js
routes/categorizationRoutes.js
routes/dashboardRoutes.js
routes/emailRoutes.js
routes/gmailRoutes.js
routes/networthRoutes.js
routes/sightRoutes.js
routes/transactionRoutes.js
run_migration.js
server.js
server.md
services/accountService.js
services/analyticsService.js
services/authService.js
services/billMatcher.js
services/categorizationService.js
services/dashboardService.js
services/gmailService.js
services/networthService.js
services/parserService.js
services/sightDashboardService.js
services/sightInsightService.js
services/transactionService.js
skills-lock.json
tests/analytics-spending-guard.test.mjs
utils/adminUser.js
utils/apiResponse.js
utils/crypto.js
utils/logger.js
validators/accountValidator.js
validators/authValidator.js
validators/billValidator.js
validators/categorizationValidator.js
validators/gmailValidator.js
validators/transactionValidator.js
```

---

## `supabase/`

```
migrations/20260426120000_add_users_financial_start_date.sql
migrations/20260427120000_category_budgets_and_category_default.sql
migrations/20260428120000_recurring_transactions_account_id.sql
sql/apply_category_budgets.sql
sql/apply_recurring_transactions_bills_columns.sql
```

---

## `client/` (outside `src/`)

```
.env.example
.gitignore
eslint.config.js
frontend_CONTEXT.md
index.html
package.json
package-lock.json
README.md
vite.config.js
public/favicon.svg
public/icons.svg
```

*(Regenerate this doc after large refactors; counts may shift.)*
