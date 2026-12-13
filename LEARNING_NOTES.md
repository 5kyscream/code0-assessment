# Learning Notes & Code Walkthrough Cheat Sheet (JobTrail)

Use this guide to confidently explain any file or architectural decision during a technical review or interview.

---

## 1. End-to-End Request Flow
When you click **Add Application** in the React UI:
1. `ApplicationModal.jsx` validates required fields on the client and calls `createApplication(payload)`.
2. `client/src/api/client.js` (Axios interceptor) automatically reads `jobtrail_token` from `localStorage` and adds `Authorization: Bearer <token>`.
3. Express receives `POST /api/applications` in `server/src/routes/application.routes.js`.
4. `protect` (`middleware/auth.js`) verifies the JWT signature using `JWT_SECRET` and attaches `req.user = { id, email, name }`.
5. `validateBody(createApplicationSchema)` (`middleware/validate.js`) checks the JSON body using Zod; invalid payloads immediately jump to `errorHandler` with a `400` and field-level `errors`.
6. `createApplication` (`controllers/application.controller.js`) attaches `user: req.user.id` and saves the document via Mongoose `Application.create()`.
7. MongoDB stores the document and returns it; Express sends `201 Created` JSON.
8. `DashboardPage.jsx` refreshes both the list (`GET /api/applications`) and aggregation counts (`GET /api/applications/stats`) and shows a confirmation toast.

---

## 2. Key Engineering Decisions (Likely Interview Questions)

### Why are `server.js` and `src/app.js` split?
* `app.js` configures Express (middleware, routes, error handler) and exports `app`.
* `server.js` loads `.env`, connects to MongoDB, and calls `app.listen()`.
* Because of this split, **Supertest** imports `app.js` directly in memory during `npm test` without binding port 5000 or touching the real Atlas cluster.

### Why use BOTH Zod and Mongoose validation?
* **Zod** validates incoming HTTP data at the API boundary (fast, clean field errors like `[{ field: 'jobLink', message: '...' }]`, blocks `javascript:` URLs, trims inputs).
* **Mongoose** enforces data integrity and indexes at the database layer (`unique: true` on `email`, `ObjectId` references, compound indexes).

### How is user data isolated (IDOR prevention)?
* Every single query in `application.controller.js` includes `user: req.user.id` — e.g., `Application.findOne({ _id: req.params.id, user: req.user.id })`.
* Even if User B guesses User A's valid MongoDB `_id`, MongoDB returns `null`, and the API responds with `404 Application not found`.

### Why is `GET /api/applications/stats` registered BEFORE `GET /api/applications/:id`?
* Express matches routes top-to-bottom. If `/:id` came first, a request to `/api/applications/stats` would match `req.params.id = "stats"`, causing an invalid ObjectId `400` error.

### Why does `getStats` convert `req.user.id` with `new mongoose.Types.ObjectId(...)`?
* Mongoose auto-casts string IDs in `.find()` queries, **but NOT inside `.aggregate()` pipelines**. Without explicit `ObjectId` conversion, `$match: { user: req.user.id }` would match zero documents.

### Why does `validateQuery` attach `req.validatedQuery` instead of overwriting `req.query`?
* In **Express 5**, `req.query` is a read-only getter on the request prototype. Assigning `req.query = ...` throws a `TypeError` at runtime.

### Why `bcryptjs` instead of native `bcrypt`, and why `select: false` on password?
* `bcryptjs` is pure JavaScript, avoiding Windows C++ native build tool issues while using the same bcrypt hashing algorithm.
* `select: false` ensures `User.findById()` never accidentally leaks password hashes in JSON responses; only `login` explicitly opts in with `.select('+password')`.

### Why React Context (only for auth) instead of Redux?
* Only authentication state (`user`, `login`, `logout`, `initializing`) is genuinely global across routes. Applications and stats belong to `DashboardPage` local state, keeping the frontend simple and maintainable.
