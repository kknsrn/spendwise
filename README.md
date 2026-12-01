# 💰 SpendWise

A MERN personal finance tracker with monthly budgets, analytics charts and CSV export.

![CI](https://github.com/kknsrn/spendwise/actions/workflows/ci.yml/badge.svg)

**🔗 Live demo:** https://spendwise-q0ma.onrender.com  
**📦 Repo:** https://github.com/kknsrn/spendwise

> Hosted on a free tier — the first request after a while can take ~30–50 s while the server wakes up.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Demo user | `demo@spendwise.dev` | `demo1234` |

The demo account comes pre-loaded with three months of sample transactions and budgets.

## Features

- Track **income and expenses** with categories, payment method, notes and dates
- **Monthly dashboard**: income, expenses, balance, savings rate, category donut chart and 6-month income-vs-expense trend (Recharts)
- All analytics computed with **MongoDB aggregation pipelines** (`$group`, `$dateToString`, `$dayOfMonth`)
- **Budgets per category per month** with progress bars, over-budget warnings and "copy last month" (bulk upsert)
- Transactions list with **search, type/category filters and pagination**
- **CSV export** (RFC 4180 escaping + protection against spreadsheet formula injection)
- Category validation tied to transaction type; every query is scoped to the logged-in user
- JWT authentication, bcrypt password hashing, request validation with **Zod**, centralised error handling
- Security middleware: Helmet, rate limiting, CORS; production build served by Express as a single service

## Tech stack

- **Frontend:** React 18, TypeScript, Redux Toolkit + RTK Query, React Router, Vite, Recharts
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, Zod
- **Testing:** Jest + Supertest + mongodb-memory-server (API), Vitest (frontend logic)
- **DevOps:** GitHub Actions CI, Render (app) + MongoDB Atlas (database)

## Architecture

```
client/  React + TS (Vite)        server/  Express REST API
  src/app       store, RTK Query    src/models       Mongoose schemas
  src/features  feature slices/APIs  src/controllers  business logic
  src/pages     route components     src/routes       routers + auth/role guards
  src/components shared UI           src/middleware   auth, validation, errors
                                     tests/           Jest + Supertest
```

In production, `npm run build` builds the React app and Express serves `client/dist` alongside the `/api` routes, so the whole app deploys as one web service.

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in, returns JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/categories` | Income/expense categories |
| GET | `/api/transactions` | List (month, type, category, q, page) |
| POST | `/api/transactions` | Add transaction |
| PUT/DELETE | `/api/transactions/:id` | Edit / delete |
| GET | `/api/transactions/export` | Download CSV |
| GET | `/api/analytics/summary?month=` | Monthly summary, charts data and budget progress |
| GET/POST | `/api/budgets` | List / upsert budgets |
| POST | `/api/budgets/copy` | Copy last month's budgets |
| DELETE | `/api/budgets/:id` | Remove budget |

## Run locally

Requires Node.js 20+ and a MongoDB connection string (local MongoDB or a free Atlas cluster).

```bash
git clone https://github.com/kknsrn/spendwise.git
cd spendwise
npm run install:all
cp server/.env.example server/.env   # set MONGO_URI and JWT_SECRET

npm run dev:server   # API on http://localhost:5000
npm run dev:client   # React on http://localhost:5173 (proxies /api)
```

Demo data is seeded automatically on first start.

## Tests

```bash
npm test            # server (Jest + Supertest, in-memory MongoDB) and client (Vitest)
```

## Deploy (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster, a database user, and allow access from `0.0.0.0/0`.
2. On Render create an Environment Group named `mern-db` with your `MONGO_URI`.
3. Choose **New → Blueprint** and pick this repo (`render.yaml` is included) (`JWT_SECRET` is generated automatically).

## Author

**Saran B** — Full Stack Developer (MERN) · [GitHub](https://github.com/kknsrn)
