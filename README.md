# KhataMate

A shared-expense tracker for roommates, PG/hostel groups, and trip friends built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js).

KhataMate stores all money in **integer paise** (never floating-point), validates every request and form with **Zod**, and uses a greedy net-balance algorithm to settle group debts in the fewest possible payments.

---

## Features

- **Authentication:** Register, login, logout, and session hydration via JWT stored in an `httpOnly` cookie, `bcryptjs` password hashing, and rate-limited auth endpoints.
- **Groups:** Create groups, invite roommates with a 6-character uppercase code, and enforce strict group-membership access control.
- **Expenses:** Add, edit, and delete shared bills (creator-only edit/delete) across categories (`Rent`, `Groceries`, `Wifi`, `Chai & Snacks`, `Utilities`, `Travel`, `Dining Out`, `Other`) with optimistic UI updates and rollback.
- **Split Modes:**
  - `equal` — deterministic remainder-paise distribution so shares always sum to the exact total.
  - `exact` — custom rupee/paise amounts per member with a live "remaining to allocate" indicator.
  - `percentage` — percentage splits using Hamilton's largest-remainder method.
- **Balances & Simplified Settle-up:** Live per-member net balances, greedy minimum-transactions settle-up list, and one-click "Mark as paid" settlement recording.
- **Monthly Summary & Activity Feed:** Category spending breakdown for any month and a paginated, newest-first group activity timeline.

---

## Tech Stack

| Layer        | Technology                                                                                |
| ------------ | ----------------------------------------------------------------------------------------- |
| **Frontend** | React 18, Vite 6, React Router 7, Axios, Zod                                              |
| **Backend**  | Node.js, Express 4, Mongoose 8, Zod, Helmet, CORS, `express-rate-limit`, Morgan           |
| **Database** | MongoDB (Atlas or local)                                                                  |
| **Testing**  | Jest, Supertest, `mongodb-memory-server` (server); Vitest, React Testing Library (client) |
| **Tooling**  | npm Workspaces, ESLint 9, Prettier 3, GitHub Actions                                      |

---

## Architecture

```mermaid
flowchart LR
    C["React Client (Vite + Router)"] -->|"Axios (withCredentials)"| R["Express Routes + Zod Validate"]
    R --> M["Auth & Security Middleware"]
    M --> CTRL["Thin Controllers"]
    CTRL --> SVC["Services & Pure Ledger Logic"]
    SVC --> DB[("MongoDB via Mongoose")]
```

### Folder Structure

```text
.
├── .github/workflows/ci.yml   # Lint, format, test, and build CI
├── client/                    # React + Vite frontend
│   ├── public/favicon.svg
│   └── src/
│       ├── api/               # Axios instance + auth/groups API modules
│       ├── components/        # Reusable UI primitives, layout, ExpenseModal
│       ├── context/           # AuthContext, ToastContext
│       ├── hooks/             # useAuth, useToast, usePageTitle
│       ├── pages/             # Landing, Login, Register, Groups, GroupDetail
│       ├── styles/            # CSS design tokens + global paper-grain styles
│       ├── tests/             # Vitest + RTL component tests
│       ├── utils/             # Integer paise <-> INR formatting
│       └── validators/        # Client-side Zod schemas
└── server/                    # Node + Express API
    ├── src/
    │   ├── config/            # Env validation (Zod) + MongoDB connection
    │   ├── controllers/       # Thin HTTP controllers
    │   ├── middleware/        # Auth, Zod validate, sanitize, rate limiter, errors
    │   ├── models/            # User, Group, Expense, Settlement, Activity
    │   ├── routes/            # /api/health, /api/auth, /api/groups
    │   ├── scripts/seed.js    # Demo group + 4 users + 20 expenses + 2 settlements
    │   ├── services/          # Business logic & pure ledger algorithms
    │   ├── utils/             # AppError, asyncHandler
    │   └── validators/        # Request body, param, and query Zod schemas
    └── tests/                 # Jest unit & Supertest integration tests
```

---

## Setup & Installation

### Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- MongoDB (local daemon or MongoDB Atlas connection string)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your `MONGODB_URI` and a strong `JWT_SECRET`.

---

## Running the App

```bash
# Seed demo data (Indiranagar Flat 402, invite code: FLAT42)
npm run seed

# Run both server (:5000) and client (:5173) concurrently
npm run dev

# Run all server + client tests
npm test

# Lint and check formatting
npm run lint
npm run format:check
```

### Demo Credentials (after `npm run seed`)

- **Group:** Indiranagar Flat 402 (Invite Code: `FLAT42`)
- **Users:** `aarav@khatamate.in`, `priya@khatamate.in`, `rohan@khatamate.in`, `meera@khatamate.in`
- **Password:** `Password123!`

---

## API Endpoints

| Method   | Endpoint                                   | Auth      | Description                                            |
| -------- | ------------------------------------------ | --------- | ------------------------------------------------------ |
| `GET`    | `/api/health`                              | Public    | Server & database health status                        |
| `POST`   | `/api/auth/register`                       | Public    | Register user & set httpOnly JWT cookie                |
| `POST`   | `/api/auth/login`                          | Public    | Login & set httpOnly JWT cookie                        |
| `POST`   | `/api/auth/logout`                         | Public    | Clear auth cookie                                      |
| `GET`    | `/api/auth/me`                             | Protected | Get currently authenticated user                       |
| `POST`   | `/api/groups`                              | Protected | Create a new group with unique invite code             |
| `POST`   | `/api/groups/join`                         | Protected | Join a group using its invite code                     |
| `GET`    | `/api/groups`                              | Protected | List groups the user belongs to (with net balance)     |
| `GET`    | `/api/groups/:groupId`                     | Member    | Get group details & members                            |
| `POST`   | `/api/groups/:groupId/expenses`            | Member    | Add an expense (`equal` / `exact` / `percentage`)      |
| `GET`    | `/api/groups/:groupId/expenses`            | Member    | List group expenses (supports `?category=`)            |
| `PATCH`  | `/api/groups/:groupId/expenses/:expenseId` | Creator   | Update an expense                                      |
| `DELETE` | `/api/groups/:groupId/expenses/:expenseId` | Creator   | Delete an expense                                      |
| `POST`   | `/api/groups/:groupId/settlements`         | Member    | Record a settlement payment                            |
| `GET`    | `/api/groups/:groupId/settlements`         | Member    | List group settlements                                 |
| `GET`    | `/api/groups/:groupId/balances`            | Member    | Per-member net balances & simplified settle-up         |
| `GET`    | `/api/groups/:groupId/summary`             | Member    | Monthly category spending breakdown (`?month=YYYY-MM`) |
| `GET`    | `/api/groups/:groupId/activity`            | Member    | Paginated group activity feed (`?page=&limit=`)        |

---

## Screenshots

> _Placeholders — add screenshots before final submission._

- **Landing Page (Hero & Sample Balance Sheet):** `![Landing Page](docs/screenshots/landing.png)`
- **Groups Dashboard:** `![Dashboard](docs/screenshots/dashboard.png)`
- **Group Expenses & Add Expense Modal:** `![Group Expenses](docs/screenshots/expenses.png)`
- **Balances, Settle-Up & Monthly Summary:** `![Balances](docs/screenshots/balances.png)`

---

## Known Limitations

- **Greedy settle-up:** The `simplifyDebts` algorithm runs in $O(N \log N)$ time and guarantees at most $N - 1$ transactions, which is near-optimal for typical roommate groups, though finding the absolute global minimum for arbitrary graphs is NP-hard (subset-sum).
- **One-click full settlements:** "Mark as paid" records the full suggested transfer amount; partial custom settlements are supported by the backend API but do not yet have a separate custom-amount modal in the UI.
- **UTC month boundaries:** Monthly category summaries bucket expenses by UTC month (`YYYY-MM`).
- **No email/password reset flow yet:** Password resets and email verification are out of scope for v1.

---

## AI Development Experience

> _Template — fill this in with your real Code0 experience before submitting._

- **Tools used:** Code0 (`...`)
- **What worked well:**
  - _[e.g., Scaffolding the layered Express architecture, Zod schemas, and unit-test edge cases...]_
- **Where I had to guide or correct the AI:**
  - _[e.g., Adjusting contrast tokens, fixing workspace Jest invocation, or reviewing split rounding...]_
- **Key takeaway:**
  - _[Your reflection on building KhataMate with Code0.]_
