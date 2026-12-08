# 🩸 Sweety – Blood Glucose Tracker

Sweety lets a diabetes patient record up to **4 blood glucose readings a day** (morning fasting, after breakfast, after lunch, after dinner) and view **daily, month-to-date and previous-month reports**.

**Stack:** React (Vite) · Node.js + Express 5 · PostgreSQL · JWT auth · bcrypt · Recharts · Vitest · Playwright

![Reports page](docs/screenshots/Screenshot%20%2894%29.png)

**Highlights**

- Every reading is colour-coded **low / in range / high** (targets: below 70 is low; above 130 fasting or 180 after a meal is high).
- Reports show highest / lowest / average, **% of readings in the target range**, an **estimated A1c**, and charts (bar chart for a day, line chart per time slot for a month).
- "Today" and "future" are decided by the **user's own date** (sent as `X-Client-Date`), so it is correct in every timezone.
- Login/register are **rate-limited**; `/api/health` checks the database; interactive **API docs** at `/api/docs`.
- 59 backend tests, 10 frontend tests and a Playwright end-to-end test, all run by GitHub Actions.
- Runs and deploys on **free tiers only** (see [Deploy for free](#deploy-for-free)).

```
.
├── backend/                 Express REST API
│   ├── db/                  schema.sql (tables, constraints, index) + migrate.js
│   ├── scripts/             CLI entry points: migrate.js, seed.js
│   ├── src/
│   │   ├── config/          env + database pool
│   │   ├── routes/          URL -> controller mapping
│   │   ├── controllers/     HTTP only (read request, send response)
│   │   ├── services/        Business rules (limits, duplicates, reports)
│   │   ├── repositories/    All SQL lives here
│   │   ├── validators/      Input validation + error messages
│   │   ├── middleware/      JWT auth, error handler
│   │   └── utils/           Dates, constants, AppError
│   └── tests/               unit/ and integration/
├── e2e/                     Playwright end-to-end test (real browser + API + database)
├── frontend/                React app
│   └── src/
│       ├── api/             Axios client + one file per resource
│       ├── context/         AuthContext (login state)
│       ├── pages/           Auth, Dashboard (readings), Reports
│       ├── components/      ReadingForm, ReadingTable, ReportCard, ...
│       └── utils/           Date helpers, client-side validation
├── Dockerfile               One image: API + built frontend
├── render.yaml              Free deployment blueprint (Render)
├── .github/workflows/       CI: backend + frontend tests, e2e, Docker build
└── docker-compose.yml       PostgreSQL for local development (optional)
```

Requests flow `route → controller → service → repository → PostgreSQL`, so each layer has one job and the business rules can be tested without HTTP.

---

## Prerequisites

- Node.js 18+ (developed on Node 24)
- PostgreSQL 14+ **or** Docker

## 1. Install

```bash
cd backend  && npm install
cd ../frontend && npm install
```

## 2. Set up the database

**Option A – Docker** (creates the `sweety` and `sweety_test` databases for you):

```bash
docker compose up -d
```

**Option B – local PostgreSQL:** create two empty databases (the second one is used only by the tests):

```bash
createdb sweety
createdb sweety_test
```

Then configure and create the tables:

```bash
cd backend
cp .env.example .env        # edit DATABASE_URL / TEST_DATABASE_URL if your credentials differ, and set JWT_SECRET
npm run db:migrate          # creates the tables (safe to re-run)
npm run db:seed             # optional: demo user + sample readings
```

The seed script creates **demo@sweety.app / Demo@1234** with readings from the 1st of last month until today, so all three reports show data.

## 3. Run

```bash
# terminal 1 – API on http://localhost:5000
cd backend && npm run dev

# terminal 2 – web app on http://localhost:5173
cd frontend && npm run dev
```

In development Vite proxies `/api` to the API, so no CORS setup is needed.

## 4. Run the tests

```bash
cd backend  && npm test     # unit tests + API integration tests (needs the sweety_test database)
cd frontend && npm test     # component tests (ReadingForm, ReportCard)
cd e2e      && npm install && npm test   # end-to-end: builds the frontend, starts the API, drives Chrome
```

The backend integration tests start the real Express app against `TEST_DATABASE_URL` and **empty that database's tables** before each test – never point it at your real data.

## Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env.example` | `PORT` | API port (default 5000) |
| | `AUTH_RATE_LIMIT` | Optional: login/register attempts per 15 min per IP (default 20) |
| | `CLIENT_DIST_DIR` | Optional: folder with the built frontend (default `frontend/dist`); when it exists the API serves it |
| | `CLIENT_URL` | Allowed CORS origin(s), comma-separated (only needed if the frontend is hosted separately) |
| | `DATABASE_URL` | PostgreSQL connection string |
| | `TEST_DATABASE_URL` | Separate database for `npm test` |
| | `JWT_SECRET` | Secret used to sign login tokens |
| | `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `frontend/.env.example` | `VITE_API_URL` | Optional API base URL; leave empty in development |

---

## API

All routes are under `/api`. Errors are returned as `{ "message": "..." }` with a matching status code.
Routes other than register/login need `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password }` → `{ user, token }` |
| POST | `/auth/login` | `{ email, password }` → `{ user, token }` |
| GET | `/auth/me` | Current user |
| GET | `/readings?page=1&limit=20` | Your readings, newest first, paginated |
| POST | `/readings` | `{ date, slot, value }` |
| PUT | `/readings/:id` | Edit; fields you omit keep their value |
| DELETE | `/readings/:id` | Delete |
| GET | `/reports/daily?date=YYYY-MM-DD` | Selected date (also lists each reading with its status) |
| GET | `/reports/month-to-date?date=...` | 1st of the month → selected date |
| GET | `/reports/monthly?date=...` | The whole previous month |
| GET | `/health` | Liveness + database check |

Interactive docs (Swagger UI): **`/api/docs`**. Send your local date in the `X-Client-Date: YYYY-MM-DD` header (the web app does) so "today" is right in your timezone.

`slot` is one of `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. `date` defaults to today for reports.

A report looks like `{ type, from, to, count, highest, lowest, average, inRangePercent, readings?, trend?, estimatedA1c? }`. The daily report adds `readings` (each with a `status`); the two month reports add `trend` (one object per day, a value or `null` per slot) and `estimatedA1c`. With no readings, `count` is `0` and the stats are `null`; the UI shows an empty state.

**Target ranges** (mg/dl, common ADA self-monitoring targets): low below 70; high above 130 for the fasting reading and above 180 after meals. **Estimated A1c** = (average + 46.7) / 28.7. Both are guidance only, not medical advice.

### Validation rules

| Rule | Message |
| --- | --- |
| Value required | Please enter a glucose value. |
| Whole number 40–600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Max 4 readings per day | You can add only 4 readings per day. |
| Date not in the future | Date cannot be in the future. |

The same rules are checked in the browser for instant feedback, but the API is the source of truth. The two database rules are also backed by constraints (`UNIQUE (user_id, reading_date, slot)` and `CHECK` on slot and value) so concurrent requests can't break them.

---

## Notes

### Assumptions

- **"Future" uses the user's date.** The browser sends its local date in `X-Client-Date`. The API accepts it only if it is within one day of the UTC date (no real timezone is further away), otherwise it falls back to the server's date, so a client can't claim a future date.
- **Max 4 per day vs one per slot:** with 4 fixed slots, one-per-slot already implies at most 4. The "max 4" check runs first, so a user with a full day sees the "4 readings per day" message rather than the duplicate-slot one.
- **Report ranges** are inclusive and relative to the selected date. "Monthly" is the calendar month *before* the selected date's month. The selected date can be any past or current date.
- **Average** is rounded to 1 decimal by PostgreSQL (`ROUND(AVG(value), 1)`), so rounding is half away from zero.
- **Editing** can change date, slot and value, and runs the same rules as adding (excluding the reading being edited).
- **Passwords** need at least 8 characters. Login errors don't reveal whether the email exists.
- **JWT is kept in `localStorage`** for simplicity (see improvements below).
- **No ORM:** plain parameterised SQL through `pg`, kept in the repository layer. The schema is small enough that migrations are a single idempotent `schema.sql`.
- Bonus items done: pagination, `docker-compose.yml`, component tests, charts, status colouring, login rate limiting, OpenAPI docs, Playwright e2e test, CI, Dockerfile and a free deployment blueprint.
- **Estimated A1c from a few self-measured readings is only a rough estimate**; the UI says so.

### What I'd improve with more time

- Store the token in an `httpOnly` cookie (plus CSRF protection) instead of `localStorage`; add refresh tokens.
- Email verification / password reset (needs an email provider; free tiers exist but add setup).
- Use a migration tool (e.g. `node-pg-migrate`) instead of one idempotent `schema.sql`.
- Share one validation schema (e.g. Zod) between the API and the browser instead of two hand-written copies.
- CSV/PDF export of reports, mmol/L display, notes per reading.
- Reminder emails/notifications for days with fewer than 4 readings (a scheduled job).
- TypeScript.

---

## Deploy for free

Everything below has a free tier that needs **no credit card** (check each provider's current terms before relying on them):

| Part | Service | Notes |
| --- | --- | --- |
| App (API + frontend) | [Render](https://render.com) free web service | Sleeps after ~15 min without traffic; the first request afterwards takes about a minute |
| Database | [Neon](https://neon.com) free PostgreSQL | 1 GB, no expiry |
| CI/CD | GitHub Actions | Free for public repositories |

1. Push this repository to GitHub.
2. On Neon create a project and copy the connection string (it ends with `?sslmode=require`).
3. On Render: **New → Blueprint**, pick the repository (it reads [`render.yaml`](render.yaml)). When asked for `DATABASE_URL`, paste the Neon string. `JWT_SECRET` is generated for you.
4. Open the Render URL. The tables are created on start (`db:migrate` is idempotent). Optionally run `npm run db:seed` locally with `DATABASE_URL` pointing at Neon to load demo data.

Because the API serves the built frontend, there is no CORS setup and no second host. To run the same thing locally in containers: `docker compose --profile app up --build`.

## Screenshots

| Readings | Reports |
| --- | --- |
| ![Readings](docs/screenshots/readings.jpg) | ![Reports](docs/screenshots/reports.jpg) |

_Add a link to the 2–3 minute screen recording here._
