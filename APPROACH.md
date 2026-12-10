# Approach & Algorithm Choices

## 1. Architecture Overview

The application is split into thin, single-responsibility layers:

```text
routes -> middleware (auth, validate) -> controllers -> services -> store
```

- **`app.js` vs `server.js`**: `app.js` configures Express without binding a port, so integration tests run directly against the app via `supertest` with zero port conflicts.
- **Store isolation**: `tasksStore` and `usersStore` are the only modules that touch in-memory state. Swapping them for PostgreSQL or Redis later requires zero changes in routes, middleware, or controllers.
- **Express 5**: Native async error propagation removes manual `try/catch` / `asyncHandler` wrappers across routes.

## 2. Data Structures & Time Complexity

| Operation | Structure | Complexity | Reasoning |
| :--- | :--- | :--- | :--- |
| `GET /tasks/:id`, `PUT /tasks/:id`, `DELETE /tasks/:id` | `Map<id, Task>` | $O(1)$ avg | Avoids $O(n)$ array scans and `length + 1` ID collisions after deletions. |
| `POST /auth/register`, `POST /auth/login` | `Map<id, User>` + `Map<email, id>` | $O(1)$ avg | Secondary email index avoids scanning all users during login or duplicate checks. |
| `GET /tasks` (filter) | Single-pass `.filter()` | $O(n)$ | Evaluates `completed`, `priority` (via `Set`), and `search` in one pass. |
| `GET /tasks` (sort) | Timsort on filtered subset ($k \le n$) | $O(k \log k)$ | Sorts only matching items instead of the full dataset. |
| `GET /tasks` (paginate) | `.slice(start, end)` | $O(\text{limit})$ | Bounds response payload size (`limit <= 100`). |

### Defensive Copies
Both stores return shallow copies (`{ ...record }`) on reads and writes so external callers cannot accidentally mutate stored state outside service methods.

## 3. Notable Design Choices

- **Semantic priority sorting**: Sorting `priority` alphabetically produces `"high" < "low" < "medium"`. Instead, `compareTasks` maps `{ low: 1, medium: 2, high: 3 }` for natural ordering.
- **Deterministic tie-breaking**: When two tasks share the same sort key (e.g., identical timestamps or priority), `compareTasks` breaks ties by `id`. This keeps pagination deterministic across pages.
- **Offset vs. cursor pagination**: Offset pagination (`page` + `limit`) was chosen here because the dataset is in-memory and callers benefit from `totalItems` / `totalPages`. For large, rapidly mutating database tables, keyset (cursor) pagination would be preferred to avoid $O(\text{offset})$ scans and page drift.
- **Validation**: `zod` schemas run in a single `validate({ params, query, body })` middleware and write parsed outputs to `req.validated` (avoiding mutation of Express 5's read-only `req.query`). Strict object schemas reject unexpected junk fields.
- **Security & Auth**:
  - Passwords are hashed with Node's built-in `crypto.scrypt` + per-user random salt and verified with `crypto.timingSafeEqual` (no native addon build issues).
  - Read endpoints (`GET /tasks`, `GET /tasks/:id`) stay accessible for quick evaluation, while write endpoints (`POST`, `PUT`, `DELETE`) require a valid JWT (`401`) and verify task ownership or `admin` role (`403`).
  - Request body size is capped at `16kb`, `/auth/*` routes include an in-memory fixed-window rate limiter, and `X-Request-Id` is attached to every response for traceability.
