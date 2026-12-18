# KhataMate

> Split bills with friends. See who owes whom. Settle up with the fewest payments.

[![CI](https://github.com/Drakowarrior/frigga-technical-task/actions/workflows/ci.yml/badge.svg)](https://github.com/Drakowarrior/frigga-technical-task/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-%3E%3D20-0C7A5B)
![License: MIT](https://img.shields.io/badge/license-MIT-FFC53D)
![Stack: MERN](https://img.shields.io/badge/stack-MERN-4F46E5)

[Live Demo](LIVE_URL) · [Demo Video](VIDEO_URL) · [Screenshots](#10-screenshots-and-demo)

Built by **Karan Garg** as a technical task for **Frigga**.

![KhataMate Landing Page](docs/screenshots/01-landing-desktop.png)

---

## Table of Contents

1. [Project Description](#2-project-description)
2. [Features and Functionality](#3-features-and-functionality)
3. [Technologies Used](#4-technologies-used)
4. [Application Architecture](#5-application-architecture)
5. [Setup and Installation](#6-setup-and-installation)
6. [How to Run](#7-how-to-run)
7. [API Reference](#8-api-reference)
8. [Testing](#9-testing)
9. [Screenshots and Demo](#10-screenshots-and-demo)
10. [AI Development Experience (Code0)](#11-ai-development-experience-code0)
11. [Known Limitations and Future Work](#12-known-limitations-and-future-work)
12. [Project Structure for Contributors](#13-project-structure-for-contributors)
13. [Author and License](#14-author-and-license)

---

## 2. Project Description

Roommates, PG/hostel groups, and friends on trips constantly lose track of who paid for rent, groceries, Wi-Fi, or evening chai—and end up untangling messy chat threads or spreadsheets at the end of the month.

KhataMate keeps a shared ledger for each group in one place. Every expense is recorded in exact integer paise (never floating-point numbers), split equally, by exact amounts, or by percentage, and reflected immediately in each member's net balance. Instead of making everyone pay everyone else back individually, KhataMate computes a simplified settle-up plan with the fewest direct transfers, records settlements when payments happen, and maintains an activity feed plus a monthly category breakdown.

---

## 3. Features and Functionality

- **Authentication:** Register, login, logout, and session hydration (`/api/auth/me`) using JWTs stored in `httpOnly` cookies, `bcryptjs` password hashing, and rate-limited auth endpoints.
- **Groups:** Create a group, join an existing group via a 6-character uppercase invite code, view group members, and enforce membership checks on every group endpoint.
- **Expenses:** Add, edit, and delete expenses (creator-only edit and delete) with title, amount, payer, category (`Rent`, `Groceries`, `Wifi`, `Chai & Snacks`, `Utilities`, `Travel`, `Dining Out`, `Other`), date, and optional note. Optimistic add/delete in the UI with automatic rollback on failure.
- **Split Types:**
  - `equal` — splits across selected members with deterministic remainder-paise distribution.
  - `exact` — custom rupee/paise amounts per member with a live "remaining to allocate" indicator.
  - `percentage` — custom percentages summing to 100%, converted to integer paise using Hamilton's largest-remainder method.
- **Balances & Simplified Settle-up:** Live per-member net balance bars and a greedy minimum-transactions settle-up list.
- **Settlements:** One-click "Mark as paid" action that records a settlement between two members and updates balances immediately.
- **Activity Feed:** Paginated, newest-first timeline per group covering group creation, member joins, expense additions/edits/deletions, and settlements.
- **Monthly Category Summary:** Filterable `YYYY-MM` spending breakdown rendered with lightweight pure-CSS bars.
- **Munshi AI Assistant:** Slide-in drawer (`Ask Munshi`) with handwritten-note chat bubbles, suggested prompt chips, `500`-char counter, and a **Quick add** mode that parses natural language into an editable expense draft (never auto-saved).
- **UX & Accessibility:** Warm paper-and-ink design system (`Fraunces` + `DM Sans`), 360px mobile-first layout, skip-to-content link, keyboard-accessible modals and tabs, WCAG AA contrast, `prefers-reduced-motion` support, and loading/empty/error states on every data view.

### User Workflow

1. Register an account (or sign in with demo credentials).
2. Create a group or join one using a 6-character invite code (e.g. `FLAT42`).
3. Share the invite code with roommates or trip friends.
4. Add a shared expense and choose `Equal`, `Exact (₹)`, or `Percent (%)` split.
5. Check the **Balances & Settle-up** tab to see net balances and the simplified payment plan.
6. Click **Mark as paid** once a transfer is made to bring balances back to zero.

### Demo Credentials (after `npm run seed`)

All 4 seeded users belong to the demo group **Indiranagar Flat 402** (Invite Code: `FLAT42`).

| Name           | Email                | Password       |
| -------------- | -------------------- | -------------- |
| Aarav Sharma   | `aarav@khatamate.in` | `Password123!` |
| Priya Nair     | `priya@khatamate.in` | `Password123!` |
| Rohan Verma    | `rohan@khatamate.in` | `Password123!` |
| Meera Kulkarni | `meera@khatamate.in` | `Password123!` |

---

## 4. Technologies Used

| Layer                 | Technology                                 | Why I chose it                                                                                                                                                     |
| --------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Database**          | MongoDB + Mongoose 8                       | Document model fits nested expense splits cleanly; Mongoose enforces schema validation and compound indexes (`{ group, date }`, `{ group, category }`).            |
| **API Server**        | Node.js + Express 4                        | Lightweight, predictable routing and middleware pipeline (`helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `morgan`).                                      |
| **Frontend**          | React 18 + Vite 6 + React Router 7         | Fast HMR, clean component composition, and client-side protected routing.                                                                                          |
| **HTTP Client**       | Axios                                      | Centralised `withCredentials: true` configuration and response interceptor for consistent 401 handling and error normalization.                                    |
| **Auth & Security**   | JWT (`jsonwebtoken`) + `bcryptjs`          | Stateless auth stored in `httpOnly` cookies (inaccessible to client JS) with salted password hashing.                                                              |
| **Validation**        | Zod (client & server)                      | Shared schema discipline: validates request bodies, URL params, query strings, and environment variables on the server, plus inline form validation on the client. |
| **Server Testing**    | Jest + Supertest + `mongodb-memory-server` | Fast unit tests for pure split/balance/settle-up functions and full HTTP integration tests against an in-memory MongoDB instance.                                  |
| **Client Testing**    | Vitest + React Testing Library             | Native Vite integration for testing money formatting, protected routes, and expense form validation.                                                               |
| **Code Quality & CI** | ESLint 9 + Prettier 3 + GitHub Actions     | Enforces consistent formatting and catches lint issues automatically on every push and pull request.                                                               |

---

## 5. Application Architecture

### System Overview

```mermaid
flowchart LR
    C["React Client (Vite + Router)"] -->|"Axios (httpOnly cookie)"| R["Express Routes + Zod Validate"]
    R --> M["Auth, Sanitize & Rate-Limit Middleware"]
    M --> CTRL["Thin Controllers"]
    CTRL --> SVC["Services & Pure Ledger Logic"]
    SVC --> MDL["Mongoose Models"]
    MDL --> DB[("MongoDB")]
```

### Sequence: Add Expense & Recompute Balances

```mermaid
sequenceDiagram
    participant U as User (React UI)
    participant API as Express Route + Zod
    participant SVC as Expense & Ledger Service
    participant DB as MongoDB

    U->>API: POST /api/groups/:groupId/expenses
    API->>API: Verify JWT cookie & Zod schema
    API->>SVC: createExpense(groupId, user, payload)
    SVC->>SVC: Check group membership & computeSplits()
    SVC->>DB: Insert Expense + Activity
    DB-->>SVC: Saved documents
    SVC-->>U: 201 Created (expense)
    U->>API: GET /api/groups/:groupId/balances
    API->>SVC: getGroupBalances(groupId, userId)
    SVC->>DB: Load group Expenses & Settlements
    SVC->>SVC: computeBalances() -> simplifyDebts()
    SVC-->>U: 200 OK (balances + simplifiedDebts)
```

### Folder Structure

```text
.
├── .github/workflows/ci.yml        # GitHub Actions CI (lint, format, test, build)
├── .editorconfig
├── .eslintrc / eslint.config.mjs   # Flat ESLint 9 config for server, client, and tests
├── .prettierrc
├── LICENSE                         # MIT License
├── package.json                    # npm workspaces root scripts
├── docs/screenshots/               # Screenshot assets for README
├── client/
│   ├── .env.example
│   ├── index.html                  # Fonts, favicon, meta & Open Graph tags
│   ├── public/favicon.svg
│   ├── vite.config.js
│   └── src/
│       ├── api/                    # http.js (Axios), auth.api.js, groups.api.js
│       ├── components/
│       │   ├── groups/             # ExpenseModal (equal/exact/percent + remaining)
│       │   ├── layout/             # Navbar, ProtectedRoute
│       │   └── ui/                 # Button, Input, Select, Card, Modal, Toast, Skeleton, EmptyState, Avatar, MoneyText, HandUnderline
│       ├── context/                # AuthContext, ToastContext
│       ├── hooks/                  # useAuth, useToast, usePageTitle
│       ├── pages/                  # LandingPage, LoginPage, RegisterPage, GroupsPage, GroupDetailPage
│       ├── styles/                 # tokens.css, global.css (paper grain, reduced motion)
│       ├── tests/                  # MoneyText.test.jsx, ProtectedRoute.test.jsx, ExpenseModal.test.jsx
│       ├── utils/                  # money.js (paise <-> INR formatting)
│       └── validators/             # auth.schema.js, group.schema.js
└── server/
    ├── .env.example
    ├── jest.config.js
    └── src/
        ├── app.js                  # Express middleware & route mounting
        ├── server.js               # HTTP listener, DB connect, graceful shutdown
        ├── config/                 # env.js (Zod env validation), db.js
        ├── controllers/            # Thin HTTP handlers
        ├── middleware/             # auth.js, validate.js, sanitize.js, rateLimiter.js, errorHandler.js, notFoundHandler.js
        ├── models/                 # User, Group, Expense, Settlement, Activity
        ├── routes/                 # health.routes.js, auth.routes.js, group.routes.js
        ├── scripts/seed.js         # Seeds 4 users, 1 group, 20 expenses, 2 settlements
        ├── services/               # auth, group, expense, settlement, groupAnalytics, ledger (pure functions)
        ├── utils/                  # AppError.js, asyncHandler.js
        └── validators/             # common, auth, group, expense, settlement Zod schemas
    └── tests/
        ├── helpers/db.js           # mongodb-memory-server lifecycle
        ├── ledger.unit.test.js     # Pure split/balance/settle-up unit tests
        ├── auth.test.js            # Auth API integration tests
        ├── group.test.js           # Group API integration tests
        └── expense-settlement.test.js
```

### Design Decisions

- **Integer paise everywhere:** Storing money as IEEE-754 floats causes drift (e.g. `0.1 + 0.2 !== 0.3`). All amounts in MongoDB and server calculations are stored as positive/signed integer paise (`₹125.50` = `12550`), and formatted to `₹` only in the UI.
- **Deterministic remainder distribution:**
  - In `equal` splits, participant IDs are sorted lexicographically, each receives `Math.floor(amount / n)`, and the remaining `amount % n` paise are distributed `+1` paise to the first `amount % n` members (so `100` split 3 ways is always `[34, 33, 33]`).
  - In `percentage` splits, shares use Hamilton's largest-remainder method: each member starts with `Math.floor(amount * pct / 100)` and leftover paise go to the members with the largest fractional remainders (tie-breaking by user ID).
- **Greedy settle-up algorithm (and its trade-off):**
  1. Compute each member's net balance (`paid - owed + settlementsPaid - settlementsReceived`). Because money is conserved, the sum of all net balances is `0`, which automatically cancels circular debts.
  2. Partition into creditors (`net > 0`) and debtors (`net < 0`), sorted descending by amount.
  3. Match the largest debtor with the largest creditor, transfer `min(debt, credit)`, and repeat until all balances are `0`.
  - **Worked 3-person example:** Suppose Aarav's net is `+₹300`, Priya's is `-₹200`, and Rohan's is `-₹100`. Step 1: Priya (`-200`) pays Aarav (`+300`) `₹200` -> Aarav has `+100` left, Priya is `0`. Step 2: Rohan (`-100`) pays Aarav (`+100`) `₹100` -> everyone is `0` in **2 payments**.
  - **Complexity & honesty note:** This runs in $O(N \log N)$ time and guarantees at most $N - 1$ payments. Finding the strict global minimum number of transactions for arbitrary debt graphs is NP-hard (reduces to subset-sum), so greedy matching is a fast, deterministic heuristic that is near-optimal for real groups.
- **Zod on both client and server:** Client schemas give instant field-level feedback before a network call; server schemas enforce strict types on bodies, params, and queries as the security boundary.
- **JWT in an `httpOnly` cookie:** Keeps tokens out of `localStorage` so XSS cannot exfiltrate credentials, paired with CORS `credentials: true` and `sameSite` cookie settings.
- **Routes -> Controllers -> Services -> Models:** Controllers only unpack HTTP requests and send responses; business logic and pure math live in `services/` so they are testable without Express or HTTP.
- **Why Munshi (LLM) never computes money:** All balance and split math is deterministic integer-paise arithmetic in `ledger.service.js`. Munshi receives pre-computed balances/summaries from existing services to answer questions accurately, and `parse-expense` only returns a Zod-validated draft (never writing to MongoDB automatically).
- **Why `GROQ_API_KEY` stays on the server:** Calling Groq from Express keeps the API key out of client bundles, enforces per-user rate limiting (`20` req / `10` min), and ensures group membership and prompt-injection guardrails are applied server-side.

---

## 6. Setup and Installation

### Prerequisites

- **Node.js** `>= 20` (tested on `v24.11.1`)
- **npm** `>= 10` (tested on `11.6.2`)
- **MongoDB** (local `mongod` or a MongoDB Atlas cluster)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/Drakowarrior/frigga-technical-task.git
cd frigga-technical-task

# 2. Install dependencies for root, server, and client workspaces
npm install

# 3. Create environment files from templates
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` to set your `MONGODB_URI` and a strong `JWT_SECRET`.

### Environment Variables

#### Server (`server/.env`)

| Name             | Required                             | Example                               | Description                                        |
| ---------------- | ------------------------------------ | ------------------------------------- | -------------------------------------------------- |
| `NODE_ENV`       | No (default `development`)           | `development`                         | Runtime mode (`development`, `test`, `production`) |
| `PORT`           | No (default `5000`)                  | `5000`                                | Express server port                                |
| `MONGODB_URI`    | Yes (default local)                  | `mongodb://127.0.0.1:27017/khatamate` | MongoDB connection string                          |
| `JWT_SECRET`     | Yes (min 16 chars)                   | `replace-with-a-secure-random-secret` | Signing key for JWT auth cookies                   |
| `JWT_EXPIRES_IN` | No (default `7d`)                    | `7d`                                  | JWT expiration duration                            |
| `CORS_ORIGIN`    | No (default `http://localhost:5173`) | `http://localhost:5173`               | Comma-separated allowed frontend origins           |
| `GROQ_API_KEY`   | Optional (for Munshi AI)             | `gsk_...`                             | Server-side Groq API key (`503` on AI if missing)  |
| `GROQ_MODEL`     | No (default `openai/gpt-oss-20b`)    | `openai/gpt-oss-20b`                  | Groq chat completion model ID                      |

#### Client (`client/.env`)

| Name                | Required            | Example                     | Description                     |
| ------------------- | ------------------- | --------------------------- | ------------------------------- |
| `VITE_API_BASE_URL` | No (default `/api`) | `http://localhost:5000/api` | Base URL for Axios API requests |

---

## 7. How to Run

```bash
# Seed demo data (creates Indiranagar Flat 402, 4 users, 20 expenses, 2 settlements)
npm run seed

# Start both server (:5000) and client (:5173) concurrently
npm run dev

# Run server tests (Jest + Supertest + mongodb-memory-server)
npm run test:server

# Run client tests (Vitest + React Testing Library)
npm run test:client

# Run all tests (server + client)
npm test

# Lint and check Prettier formatting
npm run lint
npm run format:check

# Build client for production (outputs to client/dist)
npm run build --workspace=client
```

### Troubleshooting

- **MongoDB connection fails (`ECONNREFUSED` or `querySrv` error):** Verify `MONGODB_URI` in `server/.env`. If using MongoDB Atlas, ensure your current IP address is whitelisted in Atlas Network Access.
- **Port `5000` or `5173` already in use:** Change `PORT` in `server/.env` (and update `VITE_API_BASE_URL` in `client/.env`) or stop the conflicting process.
- **Cookies not sticking / 401 after login:** Ensure `CORS_ORIGIN` in `server/.env` matches the exact browser origin (e.g. `http://localhost:5173`, not `127.0.0.1` if visiting `localhost`), and that requests use `withCredentials: true`.

---

## 8. API Reference

| Method   | Endpoint                                       | Auth Required | Description                                                |
| -------- | ---------------------------------------------- | ------------- | ---------------------------------------------------------- |
| `GET`    | `/api/health`                                  | No            | Server uptime and MongoDB connection state                 |
| `POST`   | `/api/auth/register`                           | No            | Register a user and set `httpOnly` JWT cookie              |
| `POST`   | `/api/auth/login`                              | No            | Authenticate user and set `httpOnly` JWT cookie            |
| `POST`   | `/api/auth/logout`                             | No            | Clear the auth cookie                                      |
| `GET`    | `/api/auth/me`                                 | Yes           | Return the currently authenticated user                    |
| `POST`   | `/api/groups`                                  | Yes           | Create a new group with a unique 6-char invite code        |
| `POST`   | `/api/groups/join`                             | Yes           | Join a group by `inviteCode`                               |
| `GET`    | `/api/groups`                                  | Yes           | List user's groups with batched `myNetPaise`               |
| `GET`    | `/api/groups/:groupId`                         | Yes (Member)  | Get group details and populated members                    |
| `POST`   | `/api/groups/:groupId/expenses`                | Yes (Member)  | Add an expense (`equal`, `exact`, or `percentage`)         |
| `GET`    | `/api/groups/:groupId/expenses`                | Yes (Member)  | List group expenses (supports `?category=&page=&limit=`)   |
| `PATCH`  | `/api/groups/:groupId/expenses/:expenseId`     | Yes (Creator) | Edit an expense (creator only)                             |
| `DELETE` | `/api/groups/:groupId/expenses/:expenseId`     | Yes (Creator) | Delete an expense (creator only)                           |
| `POST`   | `/api/groups/:groupId/settlements`             | Yes (Member)  | Record a payment between two group members                 |
| `GET`    | `/api/groups/:groupId/settlements`             | Yes (Member)  | List recorded settlements                                  |
| `GET`    | `/api/groups/:groupId/balances`                | Yes (Member)  | Per-member net balances and `simplifiedDebts`              |
| `GET`    | `/api/groups/:groupId/summary`                 | Yes (Member)  | Monthly spending breakdown by category (`?month=YYYY-MM`)  |
| `GET`    | `/api/groups/:groupId/activity`                | Yes (Member)  | Paginated group activity feed (`?page=&limit=`)            |
| `POST`   | `/api/groups/:groupId/assistant/chat`          | Yes (Member)  | Ask Munshi about group expenses, balances & summary        |
| `POST`   | `/api/groups/:groupId/assistant/parse-expense` | Yes (Member)  | Parse natural-language text into a validated expense draft |

### Sample Request & Response: Create Expense

**Request:** `POST /api/groups/6759a1b2c3d4e5f678901234/expenses`

```json
{
  "title": "Evening Filter Coffee & Samosas",
  "amount": 22000,
  "paidBy": "6759a1b2c3d4e5f678901111",
  "category": "Chai & Snacks",
  "splitType": "equal",
  "note": "Corner stall after work"
}
```

**Response (`201 Created`):**

```json
{
  "success": true,
  "data": {
    "expense": {
      "_id": "6759a1c9c3d4e5f678909999",
      "group": "6759a1b2c3d4e5f678901234",
      "title": "Evening Filter Coffee & Samosas",
      "amount": 22000,
      "category": "Chai & Snacks",
      "splitType": "equal",
      "splits": [
        { "user": { "_id": "6759a1b2c3d4e5f678901111", "name": "Aarav Sharma" }, "amount": 5500 },
        { "user": { "_id": "6759a1b2c3d4e5f678901112", "name": "Priya Nair" }, "amount": 5500 },
        { "user": { "_id": "6759a1b2c3d4e5f678901113", "name": "Rohan Verma" }, "amount": 5500 },
        { "user": { "_id": "6759a1b2c3d4e5f678901114", "name": "Meera Kulkarni" }, "amount": 5500 }
      ]
    }
  }
}
```

---

## 9. Testing

- **Server unit tests (`server/tests/ledger.unit.test.js`):** Covers `computeSplits` (100/3 and 10/3 rounding, single member, exact validation, Hamilton percentage rounding), `computeBalances` (zero-sum invariant, settlements), and `simplifyDebts` (settled state, circular debts, asymmetric circular debts, multi-party simplification).
- **Server integration tests (`auth.test.js`, `group.test.js`, `expense-settlement.test.js`):** Runs against `mongodb-memory-server` via Supertest, testing registration/login/logout/me, duplicate emails, wrong passwords, invite codes, non-member 403s, creator-only edit/delete, settlements, live balances, monthly summaries, and activity pagination.
- **Client component tests (`MoneyText.test.jsx`, `ProtectedRoute.test.jsx`, `ExpenseModal.test.jsx`, `MunshiDrawer.test.jsx`):** Uses Vitest + React Testing Library to verify paise-to-INR formatting, auth route guards, live split-allocation validation, and Munshi chat/quick-add flows.

```bash
npm test
```

### Quality Checklist

- [![CI](https://github.com/Drakowarrior/frigga-technical-task/actions/workflows/ci.yml/badge.svg)](https://github.com/Drakowarrior/frigga-technical-task/actions/workflows/ci.yml)
- **Server Tests (`npm run test:server`):** 5 suites passed, **41/41 tests passed**
- **Client Tests (`npm run test:client`):** 4 files passed, **12/12 tests passed**
- **ESLint (`npm run lint`):** 0 errors, 0 warnings
- **Prettier (`npm run format:check`):** All matched files formatted
- **Production Build (`npm run build --workspace=client`):** Vite build succeeded

### Responsive and Browser Support

Audited with Playwright (`node client/scripts/responsive-audit.mjs`) across **10 viewports**: `320x568`, `360x740`, `390x844`, `430x932`, `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080`, `2560x1440`.

- **Chromium (Playwright):** 10/10 viewports passed (**0 issues** — 0 horizontal overflows, 0 tap targets `< 44px`, 0 inputs `< 16px`, 0 mobile text `< 14px`).
- **WebKit / Safari (Playwright):** 4/4 key viewports (`320x568`, `360x740`, `768x1024`, `1280x800`) passed (**0 issues**).
- **Firefox (Playwright):** Skipped in this macOS environment due to Playwright `firefox-1586` Nightly profile launch error (`Could not find profile folder`).
- **Accessibility & Lighthouse:** Live Chrome Lighthouse was not run in this environment because Chrome remote debugging was not active; automated checks verified `>= 44px` tap targets, `16px` mobile inputs, WCAG AA contrast tokens, `prefers-reduced-motion` support, focus traps in modals/drawers, and `aria-live` announcements.

---

## 10. Screenshots and Demo

- **Demo Recording:** [Local walkthrough (WebM)](docs/demo/khatamate-demo.webm) · [Hosted Demo Video](VIDEO_URL) (login -> add expense -> view balances -> settle up)

### Desktop Gallery (1440x900)

| View                                                                                | Screenshot                                                                   |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Groups Dashboard** — Summary strip (`You are owed / You owe / Net`) & group cards | ![Dashboard desktop](docs/screenshots/02-dashboard-desktop.png)              |
| **Group Expenses** — Date-grouped bills with category tags & creator-only actions   | ![Group expenses desktop](docs/screenshots/03-group-expenses-desktop.png)    |
| **Add Expense Modal** — Percent split with live `"5% remaining"` indicator          | ![Add expense modal](docs/screenshots/04-add-expense-modal-desktop.png)      |
| **Balances & Settle-Up** — Per-member bars, simplified transfers & monthly summary  | ![Balances and settle-up](docs/screenshots/05-balances-settleup-desktop.png) |
| **Activity Feed** — Newest-first chronological ledger timeline                      | ![Activity feed](docs/screenshots/06-activity-feed-desktop.png)              |
| **Munshi AI Assistant** — Answering `"Who owes me money?"` from group data          | ![Munshi chat](docs/screenshots/07-munshi-chat-desktop.png)                  |

### Works on Every Screen (Mobile 390x844 & Tablet 768x1024)

| Mobile Landing (390x844)                                  | Mobile Group (390x844)                                | Mobile Add Expense (390x844)                                      | Tablet Balances (768x1024)                     |
| --------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------- |
| ![Landing mobile](docs/screenshots/08-landing-mobile.png) | ![Group mobile](docs/screenshots/09-group-mobile.png) | ![Add expense mobile](docs/screenshots/10-add-expense-mobile.png) | ![Tablet view](docs/screenshots/11-tablet.png) |

---

## 11. AI Development Experience (Code0)

I used Code0 inside VS Code on the finished project, alongside Antigravity (which I used to scaffold and build). Code0 ran in an approval mode: it could explore and explain the repo freely, but had to submit a plan that I approved before it could change code, and each approved plan became tracked tasks verified with `npm run test:server`. It was good at tracing code and finding existing behaviour. It was weaker at knowing what the repo already covered, so I reviewed every plan and result before accepting it.

### Task 1: Understanding the settle-up algorithm (read-only)

- **What I asked Code0:** `"Explain how simplifyDebts works in this repo, step by step. Use this example: A is owed 500, B owes 200, C owes 300. Which file is it in, what does it return, and what edge cases might it not handle?"`
- **What it produced:** Located `simplifyDebts` in `server/src/services/ledger.service.js`, explained partitioning into creditors and debtors, sorting, and a two-pointer settlement pass, traced the example to `C` pays `A` `300` and `B` pays `A` `200` (2 transactions), and listed edge cases: input balances not summing to zero, floating-point amounts, and greedy matching not being guaranteed globally minimal.
- **What I verified myself:** [MISSING: ask Karan]
- **Outcome:** [MISSING: ask Karan]

### Task 2: Understanding `computeSplits` and remainder paise (read-only)

- **What I asked Code0:** `"Explain how computeSplits handles equal, exact and percent splits in this repo. Show me exactly what happens when 100 rupees (10000 paise) is split equally between 3 people, and who gets the extra paise."`
- **What it produced:** Explained the three split modes (`equal`, `exact`, `percentage`) in `server/src/services/ledger.service.js` and showed that equal split uses `Math.floor(amount / count)` plus one extra paise to the first participants in sorted user-ID order, so `10000` across `3` people gives `3334`, `3333`, `3333`. It also pointed to the existing unit test for the same rule in `server/tests/ledger.unit.test.js`.
- **What I verified myself:** [MISSING: ask Karan]
- **Outcome:** [MISSING: ask Karan]

### Task 3: Planning and adding edge-case tests for `computeSplits`

- **What I asked Code0:** `"Review the existing tests for computeSplits. Plan additional edge-case tests (for example 1 paise split 3 ways, percentages that do not sum to 100, a single participant, very large amounts). Show me the plan first."`
- **What it produced:** Submitted a written plan that I approved, then added tests in `server/tests/ledger.unit.test.js`. The first batch added the 1-paise split across 3 people; a second reviewed plan added boundary tests for equal, exact, and percentage splits (missing or duplicate participants, negative or non-integer amounts, invalid percentages, floating-point totals).
- **What I verified myself:** Ran `npm run test:server` after each step and reviewed the tests; [MISSING: ask Karan]
- **Outcome:** The server suite ran with all tests passing (`5` suites, `42` tests passing on `main`).

### Task 4: Tightening expense validation (Zod)

- **What I asked Code0:** `"Find the Zod schema used when creating an expense. Plan stricter validation for amount (positive integer paise, sensible maximum), title length, and split participants (no duplicates). Show me the plan first."`
- **What it produced:** Found `createExpenseSchema` in `server/src/validators/expense.validator.js` and reported that `amount` (positive integer, max `1,000,000,000` paise via `MAX_AMOUNT_PAISE`) and `title` (`1–120` characters) were already enforced. It added duplicate-participant rejection (`duplicateFreeIds` in `participantsSchema` and `splitsSchema`) in Zod for create and update across `equal`, `exact`, and `percentage` splits, plus API tests in `server/tests/expense-settlement.test.js`.
- **What I verified myself:** [MISSING: ask Karan]
- **Outcome:** Duplicate participants are now rejected earlier by Zod validation with `400`; existing amount and title limits remain unchanged.

### Task 5: Reviewing expense edit and delete authorization

- **What I asked Code0:** `"Review the expense edit and delete routes for authorization gaps, such as a user who is not the creator or not a group member. List any issues you find with file and line."`
- **What it produced:** A read-only review by a helper agent that found no authorization gaps. It cited the group membership guard (`getGroupByIdForMember` in `server/src/services/group.service.js`) and creator checks (`updateExpense` and `deleteExpense` in `server/src/services/expense.service.js`, wired in `server/src/routes/group.routes.js`), along with the existing test where a non-creator member is denied edit and delete in `server/tests/expense-settlement.test.js`.
- **What I verified myself:** [MISSING: ask Karan]
- **Outcome:** No code change needed; confidence in the authorization path.

### Where Code0 was wrong or incomplete, and how I caught it

- Its first test plan proposed tests that already existed (percentages not summing to 100, a single-participant equal split) and listed 6 tasks while saying 7 tests. I noticed this when I compared the plan to `server/tests/ledger.unit.test.js`; Code0 then rewrote the plan to cover only the real gaps.
- Its first plan submission failed with a validation error (no work item open) and its plan was flagged for missing a Context section and verification commands; it revised and resubmitted.
- While I asked for one task only, it started the next task by mistake and said so.
- The free model hit its daily request limit mid-run and Copilot reported not authenticated; I resumed after that.
- Its "stricter validation" plan turned out to be mostly already implemented; the real gap was duplicate participants.

---

## 12. Known Limitations and Future Work

- **No real-time sync:** Changes made by another roommate appear on refresh or after an action, not via WebSockets/SSE.
- **Single currency (INR):** Amounts are formatted in Indian Rupees (`₹`) and stored as paise; multi-currency groups are not supported.
- **No email invites or password reset:** Joining relies on sharing the 6-character invite code; password reset and email verification are not implemented yet.
- **Greedy settle-up heuristic:** Guarantees at most $N - 1$ payments in $O(N \log N)$ time, but is not guaranteed to find the global minimum on contrived subset-sum graphs.
- **One-click full settlements in UI:** The "Mark as paid" button settles the full suggested amount; partial custom settlements are supported by the API (`POST /settlements`) but do not yet have a custom-amount UI modal.
- **Free-tier hosting cold starts:** If deployed on free-tier Node hosting, the first request after idle periods may experience a cold-start delay.

---

## 13. Project Structure for Contributors

- **Coding conventions:** ES Modules (`"type": "module"`) across both workspaces, Prettier formatting (`singleQuote: true`, `printWidth: 100`), ESLint 9 flat config, and zero floating-point money math.
- **Commit style:** Conventional commits (e.g. `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`).
- **Adding a new API endpoint:**
  1. Define the Zod request/param/query schema in `server/src/validators/`.
  2. Put business logic in `server/src/services/` (throwing `AppError` for operational errors).
  3. Add a thin `asyncHandler` controller in `server/src/controllers/`.
  4. Wire `validate(...)` and `requireAuth` in `server/src/routes/`.
  5. Add Supertest tests in `server/tests/` and run `npm test`.

---

## 14. Author and License

- **Author:** Karan Garg
- **GitHub:** [@Drakowarrior](https://github.com/Drakowarrior)
- **LinkedIn:** [Karan Garg](LINKEDIN_URL)
- **License:** [MIT](LICENSE)
