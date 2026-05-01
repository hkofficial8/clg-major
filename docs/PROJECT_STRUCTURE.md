# SpendFlow — Project folder structure

> Paths are relative to the repository root. **`node_modules/`** and **`dist/`** are generated and omitted below. **`server/.env`** is local-only; use **`server/.env.example`**.

## Related docs

| File | Purpose |
|------|---------|
| **`RESEARCH_PAPER_CONTEXT.md`** | Technical / academic paper seed (architecture, security, features). |
| **`MAJOR_PROJECT_FILE_MATERIALS.md`** | Synopsis-style materials, competitor notes, chapter hooks, testing summary. |
| **`FULL_FILE_LISTINGS.md`** | Flat lists of files under `client/src/`, `server/`, `supabase/`. |

---

## Repository tree (high level)

```
SpendFlow/
├── package.json                 # root scripts (e.g. run client + server)
├── package-lock.json
├── .cursor/                     # optional editor config
│
├── client/                      # React (Vite) frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── package.json
│   ├── README.md
│   ├── frontend_CONTEXT.md
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       ├── api/                 # Axios → /api/*
│       ├── assets/
│       ├── components/          # analytics, auth, bills, categorization, dashboard, gmail, transactions
│       ├── context/             # TransactionContext, BillContext
│       ├── lib/                 # finance, tokens, categories, gmail gate, accountsExcludingDemo, …
│       ├── pages/
│       ├── routes/              # ProtectedRoute, OnboardingRoute, GmailRequiredRoute
│       └── …
│
├── server/                      # Node + Express API
│   ├── server.js                # HTTP entry; starts email sync job
│   ├── app.js                   # Express middleware + route mounts
│   ├── package.json
│   ├── server.md                # canonical API + DB reference
│   ├── backend_CONTEXT.md
│   ├── CHANGELOG.md
│   ├── run_migration.js
│   ├── config/db.js             # Supabase anon + service role clients
│   ├── controllers/
│   ├── routes/
│   ├── services/
│   ├── middlewares/
│   ├── validators/
│   ├── jobs/emailSyncJob.js
│   ├── lib/                     # categoryReporting, adminDummyBankAccounts, …
│   ├── utils/
│   ├── constants/
│   └── tests/
│
├── supabase/
│   ├── migrations/*.sql
│   └── sql/*.sql
│
└── docs/                        # this folder
    ├── PROJECT_STRUCTURE.md      # this file — tree + folder roles
    ├── RESEARCH_PAPER_CONTEXT.md # LLM-ready technical paper seed
    ├── MAJOR_PROJECT_FILE_MATERIALS.md
    └── FULL_FILE_LISTINGS.md     # flat file lists (client/src, server, supabase)
```

---

## Role of each top-level folder

| Folder | Role |
|--------|------|
| **`client/`** | SPA: routing, pages, feature components, API client, Context state. |
| **`server/`** | REST API, auth, Gmail sync, parsing, business logic, Zod validation. |
| **`supabase/`** | Postgres migrations and optional SQL operator scripts. |
| **`docs/`** | Paper / report / onboarding documentation. |

---

## Server layout (MVC-style)

| Directory | Role |
|-----------|------|
| **`routes/`** | Mounts under `/api/…` |
| **`controllers/`** | HTTP handlers |
| **`services/`** | DB + domain logic |
| **`middlewares/`** | Auth, Gmail gate, rate limits, errors |
| **`validators/`** | Zod schemas |
| **`jobs/`** | Background timers (e.g. Gmail sync) |
| **`utils/`** | Crypto, logging, API envelope helpers |
