# JobTrail — Full-Stack Job Application Tracker (MERN)

**JobTrail** is a full-stack web application built with **MongoDB, Express.js, React.js, and Node.js** for the Frigga Cloud Software Developer Intern technical assessment.

Students and job seekers frequently lose track of where they applied, which stage each application is in, and when to follow up across scattered spreadsheets and browser tabs. JobTrail solves this by providing an authenticated, user-scoped pipeline to log applications, filter and search roles, track real-time status counts via MongoDB aggregation, and update progress cleanly from a single dashboard.

---

## 1. Features & Functionality

* **User Authentication (JWT + bcryptjs):** Account registration, login, persistent session verification (`GET /api/auth/me`), and rate-limited auth endpoints.
* **Full Application CRUD:** Create, view, update, and delete job applications with `company`, `role`, `status` (`Applied`, `Interview`, `Offer`, `Rejected`), `appliedDate`, `jobLink`, and `notes`.
* **Inline Quick-Status Updates:** Update an application's stage directly from its dashboard card and immediately recalculate pipeline statistics.
* **Filtering, Search & Sorting:** Filter by status, perform case-insensitive search across company and role names (with regex escaping), and sort by newest, oldest, or company name.
* **Live Pipeline Analytics:** Real-time counts per status and overall response rate powered by a MongoDB aggregation pipeline (`$match` + `$group`).
* **Strict Owner Scoping (IDOR Protection):** Every database query and aggregation is scoped to the authenticated user's ID; cross-user read/write/delete attempts return `404`.
* **End-to-End Validation & Error Handling:** Client-side validation paired with server-side **Zod** schemas and centralized Express error middleware returning a consistent `{ message, errors }` JSON shape.
* **Polished UI States:** Loading skeletons, empty states (distinguishing first-time users from empty filter results), toast notifications, inline delete confirmation, and retryable error banners.

---

## 2. Technologies Used

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Backend Runtime & Framework** | Node.js + Express 5 | Minimal, standard REST API framework with native async error forwarding |
| **Database & ODM** | MongoDB Atlas + Mongoose 8 | Flexible document storage with schema constraints, indexes, and aggregation |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Stateless auth, salted password hashing, HTTP security headers, and brute-force protection |
| **Validation** | Zod 3 | Declarative request body and query validation with structured field-level errors |
| **Frontend** | React 18 + Vite 6 + React Router 6 | Fast dev/build tooling, SPA routing, and component-driven UI |
| **HTTP & State** | Axios + React Context API | Automatic Bearer token injection and 401 session handling without Redux overhead |
| **Testing** | Jest + Supertest + `mongodb-memory-server` | Isolated HTTP and database integration tests without touching production data |

---

## 3. Application Architecture

### Repository Structure

```text
code0-assessment/
├── server/
│   ├── server.js                    # Loads env, connects MongoDB, starts HTTP server
│   ├── .env.example                 # Environment variable template
│   ├── src/
│   │   ├── app.js                   # Configures Express app (imported by server.js & tests)
│   │   ├── config/db.js             # MongoDB connection & graceful disconnect helper
│   │   ├── models/                  # Mongoose schemas (User.js, Application.js)
│   │   ├── validators/              # Zod schemas (auth.validator.js, application.validator.js)
│   │   ├── middleware/              # auth.js, validate.js, errorHandler.js
│   │   ├── controllers/             # Business logic (auth & applications)
│   │   ├── routes/                  # Express routers (/api/auth, /api/applications)
│   │   └── utils/AppError.js        # Operational HTTP error class
│   └── tests/                       # Jest + Supertest integration test suite
├── client/
│   ├── .env.example                 # Frontend API URL template
│   └── src/
│       ├── api/                     # Axios instance + auth & application API helpers
│       ├── context/AuthContext.jsx  # Global auth state and session restoration
│       ├── components/              # Navbar, StatsCards, FilterBar, ApplicationCard, Modal
│       ├── pages/                   # LoginPage, RegisterPage, DashboardPage
│       └── styles/index.css         # Responsive styling and design tokens
├── CODE0_LOG.md                     # Detailed session log of Code0 activities
├── LEARNING_NOTES.md                # Architecture notes and key concepts
└── README.md
```

### Request Lifecycle

```text
React UI -> Axios (Bearer JWT) -> Express Route -> Rate Limiter / Auth Middleware
  -> Zod Validate Middleware -> Controller -> Mongoose Model -> MongoDB
  -> JSON Response (or Centralized Error Handler) -> React State -> UI Render
```

### API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Return the currently authenticated user |
| `GET` | `/api/applications` | Bearer JWT | List user's applications (`?status=&search=&sort=`) |
| `POST` | `/api/applications` | Bearer JWT | Create a new application |
| `GET` | `/api/applications/stats` | Bearer JWT | Return status counts, total, and response rate |
| `GET` | `/api/applications/:id` | Bearer JWT | Fetch a single owned application |
| `PATCH` | `/api/applications/:id` | Bearer JWT | Partially update an owned application |
| `DELETE` | `/api/applications/:id` | Bearer JWT | Delete an owned application |

---

## 4. Setup & Installation Instructions

### Prerequisites
* **Node.js** v18+ (developed and verified on Node v22.20.0)
* **npm** v9+
* A free **MongoDB Atlas** cluster (or local MongoDB instance)

### Step 1: Clone the Repository

```bash
git clone https://github.com/5kyscream/code0-assessment.git
cd code0-assessment
```

### Step 2: Configure Environment Variables

**Backend (`server/.env`):**

```bash
cp server/.env.example server/.env
```

Update `server/.env` with your MongoDB Atlas URI and a strong JWT secret:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/jobtrail?retryWrites=true&w=majority
JWT_SECRET=your_random_32_plus_character_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):**

```bash
cp client/.env.example client/.env
```

Default `VITE_API_URL=http://localhost:5000/api` works out of the box for local development.

### Step 3: Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

---

## 5. Instructions to Run the Application

### Run Backend API (Terminal 1)

```bash
cd server
npm run dev
```

Expected output:
* `MongoDB connected: ...`
* `JobTrail API running on http://localhost:5000`

Verify health check: `GET http://localhost:5000/api/health`

### Run React Frontend (Terminal 2)

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Automated Integration Tests

Tests run against an isolated in-memory MongoDB instance (`mongodb-memory-server`) and require no external database setup:

```bash
cd server
npm test
```

---

## 6. Live Deployment, Screenshots & Demonstration

* **Live Application (Vercel):** https://code0-assessment.vercel.app
* **Backend API Health Check (Render):** https://code0-assessment.onrender.com/api/health


> *Note: The backend runs on Render's free tier and spins down after 15 minutes of inactivity. The first request after idle may take ~30–50 seconds while the server wakes up.*

### Dashboard
![JobTrail Dashboard](docs/screenshots/dashboard.png)

### Add / Edit Application Modal
![Add Application Modal](docs/screenshots/modal.png)

### Automated Integration Test Suite (`npm test`)
![Automated Tests](docs/screenshots/tests.png)

### Code0 Security Reviewer Audit in VS Code (Part 1 — Controller Review)
![Code0 Security Review Part 1](docs/screenshots/code0-security-1.jpg)

### Code0 Security Reviewer Audit in VS Code (Part 2 — Auth Middleware & Action Items)
![Code0 Security Review Part 2](docs/screenshots/code0-security-2.jpeg)

---

## 7. Testing & Known Limitations

### What Was Tested & Verified
* **Automated Integration Tests (`server/tests/`):** 12 test cases covering health check, registration/login validation, duplicate email `409`, JWT auth middleware, full CRUD lifecycle, safe regex search (`C++`), invalid ObjectId `400` / missing `404` handling, MongoDB aggregation counts, and strict cross-user isolation (confirming User B cannot read, modify, or delete User A's applications).
* **Manual End-to-End Workflows:** Tested account creation, session persistence across page refresh, adding/editing/deleting applications, quick-status dropdown updates, filter/search combinations, invalid URL rejection, and server-offline error handling.

### Known Limitations & Future Improvements
* **Token Storage:** JWT is currently stored in `localStorage` for simplicity; a production deployment should migrate to `HttpOnly`, `SameSite=Strict` cookies with short-lived access tokens and refresh token rotation.
* **Pagination:** `GET /api/applications` currently returns all matching records for a user. Cursor- or page-based pagination should be added once a user tracks hundreds of applications.
* **Out-of-Scope Features:** Email follow-up reminders, resume/cover-letter file uploads, drag-and-drop Kanban view, and OAuth social login are intentionally deferred to keep the core workflow focused and reliable.
* **Free-Tier Cold Starts:** The Express API is hosted on Render's free tier, which spins down after 15 minutes of inactivity and can add a 30–50 second delay on the first request after idle.

---

## 8. AI Development Experience (Code0)

I used the **Code0 VS Code extension** (`frigga.code0`, configured with OpenRouter) directly inside VS Code alongside official documentation and general AI learning tools to plan, understand, test, review, and harden the MERN stack implementation.

Using Code0's specialized agents (`Code-Zero`, `Test Writer`, `Security Reviewer`, `Bug Hunter`, and `PR Reviewer`) kept each task focused—from understanding the separation of `server.js` and `app.js` to auditing authentication, generating integration tests, and checking edge cases before committing. Every AI-assisted change was independently verified by running the API, inspecting MongoDB records, executing automated tests, and reviewing every line of code before accepting it. Full session logs are tracked in [`CODE0_LOG.md`](./CODE0_LOG.md).

---

## 9. Specific Tasks Where Code0 Was Used

### Activity 1 — Understanding Express App vs. Server Entry-Point Separation (`Code-Zero` Agent)
* **How Code0 helped:** Explained how decoupling Express setup in `server/src/app.js` from port binding and database initialization in `server/server.js` allows integration tests (Supertest) to import the app in memory without opening a live network port.
* **Independent verification:** Confirmed the request lifecycle by tracing middleware execution on `GET /api/health` and verifying that `server/tests/` imports `src/app.js` cleanly without triggering `app.listen()`.
* **Final outcome:** Retained the decoupled entry-point architecture across the entire backend, enabling clean, port-free Jest + Supertest runs.

### Activity 2 — Database Connection & Fail-Fast Startup Sequence (`Code-Zero` Agent)
* **How Code0 helped:** Assisted in structuring `server/src/config/db.js` with Mongoose connection handling and ensuring `server/server.js` validates required environment variables and connects to MongoDB before accepting HTTP traffic.
* **Independent verification:** Tested both a valid MongoDB Atlas URI (confirming successful connection logs before server start) and an intentionally invalid password (confirming fast failure via `serverSelectionTimeoutMS: 5000` and non-zero process exit instead of hanging).
* **Final outcome:** Production-safe startup sequence with graceful `SIGINT`/`SIGTERM` shutdown in `server/server.js` and `server/src/config/db.js`.

### Activity 3 — MongoDB Aggregation Pipeline for Dashboard Statistics (`Code-Zero` Agent)
* **How Code0 helped:** Helped design the `$match` + `$group` aggregation pipeline in `GET /api/applications/stats` to compute per-status application counts scoped to the authenticated user's `ObjectId`.
* **Independent verification:** Seeded applications across all four statuses (`Applied`, `Interview`, `Offer`, `Rejected`), verified that route registration placed `/stats` before `/:id`, and compared returned counts and response rate directly against records in MongoDB.
* **Final outcome:** Accurate, zero-filled status counts and response-rate metrics powering the dashboard `StatsCards` component.

### Activity 4 — Security Audit on Auth, Validation & Express 5 Compatibility (`Security Reviewer` / `Bug Hunter` Agent)
* **How Code0 helped:** Audited `server/src/` for common MERN vulnerabilities—password leakage, cross-user IDOR access, unsafe `jobLink` URL schemes, regex injection in search queries, and Express 5 `req.query` immutability.
* **Independent verification:** Manually tested malformed payloads (`javascript:alert(1)` in `jobLink`, regex characters like `C++` in `?search=`, invalid ObjectIds, and cross-user access attempts) and confirmed proper `400`/`401`/`404` responses without leaking stack traces or password hashes.
* **Final outcome:** Added `select: false` on `User.password`, `http/https` URL protocol validation, `escapeRegex()` for search, rate limiting on auth routes, and `req.validatedQuery` in `validate.js` for Express 5 compatibility.

### Activity 5 — Automated Integration Testing & Pre-Submission Review (`Test Writer` & `PR Reviewer` Agents)
* **How Code0 helped:** Assisted in writing and reviewing the Jest + Supertest + `mongodb-memory-server` test suite (`server/tests/auth.test.js` and `server/tests/applications.test.js`) and checking final diffs for dead code and error-handling consistency.
* **Independent verification:** Executed `npm test` locally until all 12 tests passed, and intentionally broke an owner-scoping filter temporarily to verify the cross-user isolation test caught the regression before restoring the fix.
* **Final outcome:** Verified, repeatable automated test suite covering auth, CRUD, validation, filtering, aggregation, and multi-user data isolation.
