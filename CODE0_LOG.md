# Code0 Development Log

Running log of how the **Code0 VS Code extension (`frigga.code0`)** was used across the development, testing, security hardening, and review of **JobTrail**.

> **Before final submission:** Run each Code0 prompt below in VS Code on your local repo, paste the actual observation/output you verified, and save a screenshot in `docs/screenshots/`.

---

## Entry 1: Understanding `server.js` and `app.js` Separation
- **Agent / mode used:** `Code-Zero` (Ask / review mode)
- **What I asked Code0:** Explain how `server/server.js` and `server/src/app.js` interact and why keeping them separate matters for testing.
- **What it answered:** Detailed how `app.js` configures middleware and routes without binding a port, while `server.js` owns environment loading, DB connection, and `app.listen()`.
- **How I checked it was right:** Started the server via `npm run dev`, called `GET /api/health`, and confirmed Supertest tests import `src/app.js` directly without opening port 5000.
- **Anything I changed:** Kept `app.js` strictly side-effect free (no DB connection or `dotenv.config()` inside `app.js`).
- **Final outcome:** Clean testable entry point in `server/server.js` and `server/src/app.js`.

---

## Entry 2: MongoDB Connection & Fail-Fast Startup
- **Agent / mode used:** `Code-Zero`
- **What I asked Code0:** Review `server/src/config/db.js` and `server/server.js` to ensure the server connects to MongoDB before listening and fails clearly on bad credentials.
- **What it answered / suggested:** Confirmed connect-before-listen flow, `serverSelectionTimeoutMS: 5000`, and graceful shutdown hooks on `SIGINT`/`SIGTERM`.
- **How I checked it was right:** Tested startup with a valid Atlas URI (saw `MongoDB connected`) and temporarily tested a wrong password in `.env` (confirmed fast exit with a clear error message).
- **Anything I changed:** Added `validateEnvironment()` in `server.js` so missing `MONGO_URI` or `JWT_SECRET` fails immediately with setup guidance.
- **Final outcome:** Reliable database startup sequence in `server/src/config/db.js` and `server/server.js`.

---

## Entry 3: MongoDB Aggregation Pipeline for `/api/applications/stats`
- **Agent / mode used:** `Code-Zero`
- **What I asked Code0:** Review the `getStats` aggregation pipeline in `server/src/controllers/application.controller.js` for user scoping, ObjectId conversion, and zero-count defaults.
- **What it answered / suggested:** Verified `$match` uses `new mongoose.Types.ObjectId(req.user.id)` (because aggregation pipelines do not auto-cast strings to `ObjectId` like `find()` does) and zero-fills missing statuses.
- **How I checked it was right:** Seeded records across all 4 statuses and verified `/api/applications/stats` output matches exact counts in MongoDB and Jest tests.
- **Anything I changed:** Added `responseRate` calculation alongside raw per-status counts.
- **Final outcome:** Verified aggregation endpoint in `server/src/controllers/application.controller.js`.

---

## Entry 4: Security & Bug Audit on Auth, Validation, and Express 5
- **Agent / mode used:** `Security Reviewer` & `Bug Hunter`
- **What I asked Code0:** Audit `server/src/` for security issues, IDOR risks, input validation gaps, and Express 5 bugs.
- **What it answered / flagged:** Checked password projection (`select: false`), URL protocol injection (`javascript:` links), regex escaping in search queries, rate limiting on auth routes, and Express 5 read-only `req.query`.
- **How I checked it was right:** Sent malformed payloads (`javascript:alert(1)`, `search=C++`, invalid ObjectIds, and cross-user requests) and checked HTTP status codes and response bodies.
- **Anything I changed / verified:** Kept `req.validatedQuery` instead of mutating `req.query` directly (Express 5 compatibility), and kept auth rate limiter disabled only when `NODE_ENV === 'test'`.
- **Final outcome:** Hardened middleware and validators across `server/src/middleware/` and `server/src/validators/`.

---

## Entry 5: Automated Integration Test Suite & Final PR Review
- **Agent / mode used:** `Test Writer` & `PR Reviewer`
- **What I asked Code0:** Review and expand Jest + Supertest tests in `server/tests/` for edge cases and run a pre-submission review across the diff.
- **What it answered / suggested:** Checked coverage for auth errors, CRUD lifecycle, validation failures, stats aggregation, and cross-user isolation; reviewed naming and cleanup across client and server files.
- **How I checked it was right:** Ran `npm test` (all tests passed), then temporarily removed `user: req.user.id` in one query to verify the isolation test failed as expected before reverting.
- **Final outcome:** Passing automated integration test suite and clean final commit history.
