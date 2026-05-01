# SpendFlow Backend — CHANGELOG

> All notable changes to the SpendFlow backend are documented here.
> Format: newest version first.

---

## [v2.0.0] — 2026-04-06 — Auth System Refactor + Improvements

### Overview
Full refactor of the authentication system from manual JWT/bcrypt to **Supabase Auth**.
Added rate limiting, enhanced `/me` endpoint with financial stats, robust user sync,
and transaction filtering/pagination.

---

### 🆕 New Files

| File | Description |
|------|-------------|
| `middlewares/rateLimiter.js` | Auth rate limiter (15 req/15min) + general limiter (100 req/15min) |
| `services/authService.js` | Centralized Supabase Auth helper — all auth operations in one place |

---

### ✏️ Modified Files

| File | What Changed |
|------|-------------|
| `services/authService.js` | UPSERT sync (race-safe), `getUserProfile()` with financial stats, `connectGmail()` helper |
| `middlewares/authMiddleware.js` | Uses `supabase.auth.getUser()` instead of `jwt.verify()`, token pre-check, auto user sync, IP logging |
| `controllers/authController.js` | Enhanced `/me` returns stats, delegates to authService, cleaner error handling |
| `controllers/transactionController.js` | Switched to `supabaseAdmin`, added `?type=` / `?category=` filters, `?page=` / `?limit=` pagination |
| `routes/authRoutes.js` | `authLimiter` applied to all public auth routes; removed Passport references |
| `app.js` | Added `generalLimiter` on all `/api/*`, body size limit `1mb`, removed `passport.initialize()` |
| `config/db.js` | Added warning log when service role key is missing |
| `validators/authValidator.js` | Added `phoneOtpSchema`, `verifyOtpSchema`, `forgotPasswordSchema`, `updatePasswordSchema` |
| `package.json` | Added `express-rate-limit` |
| `.env` / `.env.example` | Removed `JWT_SECRET`, `GOOGLE_CLIENT_*` (no longer needed) |

---

### 🗑️ Removed Files

| File | Reason |
|------|--------|
| `config/passport.js` | Supabase handles Google OAuth natively — Passport not needed |

---

### 🗑️ Removed Packages

| Package | Reason |
|---------|--------|
| `bcryptjs` | Supabase hashes passwords internally |
| `jsonwebtoken` | Supabase issues and verifies JWTs |
| `passport` | Supabase handles OAuth natively |
| `passport-google-oauth20` | Same as above |

---

### ➕ New API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/phone/send-otp` | ❌ | Send SMS OTP via Supabase |
| `POST` | `/api/auth/phone/verify-otp` | ❌ | Verify OTP + return session |
| `GET` | `/api/auth/gmail-status` | ✅ | Check if Gmail is connected |
| `POST` | `/api/auth/forgot-password` | ❌ | Send password reset email |
| `POST` | `/api/auth/update-password` | ✅ | Change password (logged in) |
| `POST` | `/api/auth/logout` | ❌ | Sign out |

---

### 🔄 Changed API Behaviour

#### `GET /api/auth/me` — Enhanced Response
Before (v1):
```json
{
  "user": { "id", "name", "email", "auth_provider", "gmail_connected", "created_at" }
}
```
After (v2):
```json
{
  "user": {
    "id", "name", "email", "phone", "auth_provider", "gmail_connected", "created_at",
    "stats": {
      "total_transactions": 2,
      "total_income": 5000.00,
      "total_expense": 1200.00,
      "balance": 3800.00
    }
  }
}
```

#### `GET /api/transactions` — Filtering & Pagination
New optional query params:
```
?type=income          → filter by type
?category=Food        → filter by category
?page=2&limit=20      → paginate (max 100/page)
```

#### `GET /api/auth/google` — Changed Flow
Before (v1): Passport redirected the browser directly
After (v2): Returns a JSON `{ url }` — frontend redirects the user

---

### 🔒 Security Improvements

| Improvement | Detail |
|-------------|--------|
| Rate limiting | Auth routes: 15 req/15min; General API: 100 req/15min |
| Token pre-check | Reject tokens < 20 chars or not 3-part before calling Supabase |
| Auto user sync | `ensureUserInPublicTable()` runs on every authenticated request |
| IP logging | Failed auth attempts log the requesting IP |
| Body size limit | `express.json({ limit: '1mb' })` prevents payload abuse |
| Anti-enumeration | Login always returns "Invalid email or password" (generic) |
| Forgot password | Always returns success (doesn't reveal if email exists) |
| Explicit CORS | `methods` and `allowedHeaders` now explicitly set |

---

### 🗄️ Database Changes

**Migration applied via Supabase MCP** — no manual SQL needed.

Tables created in this version (were missing in v1):
- `public.users` (with RLS)
- `public.transactions` (with RLS)

Full schema:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.users (
  id              UUID PRIMARY KEY,
  email           TEXT UNIQUE,
  phone           TEXT UNIQUE,
  name            TEXT,
  auth_provider   TEXT NOT NULL DEFAULT 'email',
  gmail_connected BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.transactions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  category    TEXT NOT NULL,
  description TEXT,
  date        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_date ON public.transactions(date DESC);
```

RLS Policies:
```sql
-- users table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Service role can insert users" ON public.users FOR INSERT WITH CHECK (true);

-- transactions table
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own transactions" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own transactions" ON public.transactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own transactions" ON public.transactions FOR DELETE USING (auth.uid() = user_id);
```

---

### ✅ Test Results (18/18 Passing)

| # | Test | Result |
|---|------|--------|
| 1 | Login with verified user | ✅ OK |
| 2 | `/me` — email field | ✅ `verified@spendflow.dev` |
| 3 | `/me` — name field | ✅ `Verified User` |
| 4 | `/me` — provider | ✅ `email` |
| 5 | `/me` — gmail_connected | ✅ `false` (email login) |
| 6 | `/me` — total_transactions (initial) | ✅ `0` |
| 7 | `/me` — total_income (initial) | ✅ `0` |
| 8 | `/me` — total_expense (initial) | ✅ `0` |
| 9 | `/me` — balance (initial) | ✅ `0` |
| 10 | `GET /api/auth/gmail-status` | ✅ `connected=false, provider=email` |
| 11 | `GET /api/transactions` (empty) | ✅ `count=0` |
| 12 | `POST /api/transactions` — income ₹5000 | ✅ Created |
| 13 | `POST /api/transactions` — expense ₹1200 | ✅ Created |
| 14 | `/me` after transactions — updated stats | ✅ `txns=2, income=5000, expense=1200, balance=3800` |
| 15 | `/me` with no token | ✅ 401 Blocked |
| 16 | `/me` with bad JWT | ✅ 401 Blocked |
| 17 | `/me` with malformed token | ✅ 401 Blocked |
| 18 | Unknown route `/api/nope` | ✅ 404 Caught |

---
---

## [v1.0.0] — 2026-04-05 — Initial Backend Setup

### Overview
First working version of the SpendFlow backend. Set up the entire Express server
architecture, manual JWT/bcrypt authentication, Supabase client, middleware stack,
transaction routes, and Gmail mock service.

> ⚠️ **Note**: v1 had a critical blocker — the `public.users` and `public.transactions`
> tables did not exist in Supabase yet, so all DB calls returned 500 errors.
> This was resolved in v2.0.0.

---

### 🆕 New Files (entire project scaffolded)

| File | Description |
|------|-------------|
| `server.js` | Entry point — loads dotenv, starts Express listener |
| `app.js` | Express config — middleware, routes, error handlers |
| `config/db.js` | Supabase public + admin client initialization |
| `config/passport.js` | Google OAuth 2.0 strategy (Passport.js) |
| `controllers/authController.js` | Register, login, Google OAuth callback, getMe |
| `controllers/transactionController.js` | GET + POST transactions |
| `middlewares/authMiddleware.js` | JWT verification via `jwt.verify()` |
| `middlewares/errorMiddleware.js` | Global error handler + 404 catcher |
| `middlewares/validateMiddleware.js` | Generic Zod validation middleware factory |
| `routes/authRoutes.js` | Auth endpoints wired to Passport + controller |
| `routes/transactionRoutes.js` | Transaction endpoints (all protected) |
| `routes/emailRoutes.js` | Gmail demo endpoint |
| `services/gmailService.js` | Mock Gmail receipt parser (returns fake transactions) |
| `validators/authValidator.js` | Zod schemas: `registerSchema`, `loginSchema` |
| `validators/transactionValidator.js` | Zod schema: `transactionSchema` |
| `utils/apiResponse.js` | `sendSuccess()` / `sendError()` helpers |
| `utils/logger.js` | Winston logger (console + rotating files) |
| `.env.example` | Template for all environment variables |
| `.gitignore` | Ignores `.env`, `node_modules`, `logs/` |
| `PROJECT_CONTEXT.md` | Project documentation |

---

### 📦 Packages Installed (v1)

| Package | Version | Purpose |
|---------|---------|---------|
| `express` | ^4.21.0 | Web framework |
| `@supabase/supabase-js` | ^2.45.0 | Supabase client |
| `bcryptjs` | ^2.4.3 | Password hashing *(removed in v2)* |
| `jsonwebtoken` | ^9.0.2 | JWT creation + verification *(removed in v2)* |
| `passport` | ^0.7.0 | OAuth framework *(removed in v2)* |
| `passport-google-oauth20` | ^2.0.0 | Google OAuth *(removed in v2)* |
| `cors` | ^2.8.5 | Cross-origin headers |
| `helmet` | ^7.1.0 | Security headers |
| `morgan` | ^1.10.0 | HTTP request logging |
| `winston` | ^3.14.0 | Application logging |
| `zod` | ^3.23.8 | Schema validation |
| `dotenv` | ^16.4.5 | Env variable loading |
| `nodemon` | ^3.1.4 | Dev auto-restart |

---

### 🌐 API Endpoints (v1)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | ❌ | Health check |
| `POST` | `/api/auth/register` | ❌ | Email/password signup (manual bcrypt) |
| `POST` | `/api/auth/login` | ❌ | Email/password login (manual JWT) |
| `GET` | `/api/auth/me` | ✅ | Get user profile |
| `GET` | `/api/auth/google` | ❌ | Start Google OAuth (Passport redirect) |
| `GET` | `/api/auth/google/callback` | ❌ | Google OAuth callback |
| `GET` | `/api/transactions` | ✅ | List user transactions |
| `POST` | `/api/transactions` | ✅ | Create new transaction |
| `GET` | `/api/emails/recent` | ✅ | Mock Gmail transactions |

---

### 🔐 v1 Auth Architecture (replaced in v2)

```
POST /register
  → bcrypt.hash(password)
  → INSERT INTO public.users (name, email, hashedPw, auth_provider)
  → jwt.sign({ id, email }, JWT_SECRET)          ← custom JWT

POST /login
  → SELECT * FROM users WHERE email = ?
  → bcrypt.compare(password, user.password)
  → jwt.sign({ id, email }, JWT_SECRET)          ← custom JWT

protect middleware
  → jwt.verify(token, JWT_SECRET)                ← manual verify
  → req.user = decoded

GET /auth/google
  → passport.authenticate('google')              ← passport redirect

GET /api/auth/google/callback
  → passport.authenticate('google')
  → SELECT/INSERT user by google_id
  → jwt.sign(user, JWT_SECRET)
  → redirect to CLIENT_URL/auth/callback?token=...
```

---

### ⚠️ v1 Known Issues / Blockers

| Issue | Status |
|-------|--------|
| `public.users` table not created in Supabase | ✅ Fixed in v2 |
| `public.transactions` table not created | ✅ Fixed in v2 |
| All auth routes returning 500 ("Could not find the table 'public.users'") | ✅ Fixed in v2 |
| Manual bcrypt + JWT — not using Supabase Auth features | ✅ Replaced in v2 |
| No rate limiting on auth routes | ✅ Fixed in v2 |
| Passport dependency for OAuth | ✅ Removed in v2 |
| No phone OTP support | ✅ Added in v2 |
| No password reset flow | ✅ Added in v2 |
| `/me` returns only profile (no financial stats) | ✅ Enhanced in v2 |
| `ensureUserInPublicTable` used SELECT + INSERT (race condition possible) | ✅ Fixed in v2 (UPSERT) |

---

### 🌍 Environment Variables (v1)

```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
JWT_SECRET=<random-secret>              # removed in v2
JWT_EXPIRES_IN=7d                       # removed in v2
GOOGLE_CLIENT_ID=<from-google-console>  # removed in v2
GOOGLE_CLIENT_SECRET=<from-google>      # removed in v2
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback  # removed in v2
CLIENT_URL=http://localhost:3000
```

---

## Version Summary

| Version | Date | Highlights |
|---------|------|------------|
| **v2.0.0** | 2026-04-06 | Supabase Auth, rate limiting, enhanced `/me`, DB tables created, UPSERT sync, phone OTP, password reset |
| **v1.0.0** | 2026-04-05 | Initial setup — Express, Passport, bcrypt, JWT, Supabase client, transactions, Gmail mock |
