# Osumare Task API

In-memory RESTful Task Management API built with Node.js and Express 5.

## Features

- Full task CRUD (`GET`, `POST`, `PUT`, `DELETE`) backed by an in-memory `Map` store
- Request validation (`zod`) for params, query strings, and strict JSON bodies
- Filtering (`completed`, `priority`, `search`), allowlisted semantic sorting, and pagination
- JWT authentication (`scrypt`-hashed passwords) with owner/admin authorization on write routes
- Centralized error handling, request IDs (`X-Request-Id`), security headers (`helmet`), and `/docs` Swagger UI
- Automated integration tests using Node's built-in test runner and `supertest`

## Quick Start

Requires **Node.js 20+** (tested on Node 24).

```bash
npm install
cp .env.example .env
npm run dev
```

- Server: `http://localhost:3000`
- Interactive Swagger UI: `http://localhost:3000/docs`
- Postman collection: `docs/postman_collection.json` (Login request auto-captures the JWT token)

On startup (`SEED_DATA=true`), two demo accounts and four sample tasks are seeded:
- User: `demo@osumare.test` / `DemoPass123!`
- Admin: `admin@osumare.test` / `AdminPass123!`

## Running Tests

```bash
npm test
```

## API Reference

### Auth Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a user (`201`) |
| `POST` | `/auth/login` | Public | Authenticate and receive a JWT (`200`) |
| `GET` | `/auth/me` | Bearer | Get current user profile (`200`) |

### Task Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/tasks` | Public | List tasks with filter, sort, and pagination (`200`) |
| `GET` | `/tasks/:id` | Public | Fetch a task by UUID (`200`, `404`) |
| `POST` | `/tasks` | Bearer | Create a task (`201` + `Location` header) |
| `PUT` | `/tasks/:id` | Owner/Admin | Update a task (`200`, `403`, `404`) |
| `DELETE` | `/tasks/:id` | Owner/Admin | Delete a task (`200`, `403`, `404`) |
| `GET` | `/health` | Public | Service health status (`200`) |

### Query Parameters for `GET /tasks`

| Param | Values | Default |
| :--- | :--- | :--- |
| `completed` | `true` \| `false` | — |
| `priority` | `low`, `medium`, `high` (comma-separated supported) | — |
| `search` | Case-insensitive match on `title` or `description` | — |
| `sortBy` | `createdAt`, `updatedAt`, `title`, `priority`, `completed` | `createdAt` |
| `order` | `asc` \| `desc` | `desc` |
| `page` | Integer `>= 1` | `1` |
| `limit` | Integer `1..100` | `10` |

## Sample Requests (`curl`)

### 1. Login and capture token

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@osumare.test","password":"DemoPass123!"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).data.token)")
```

### 2. Create a task

```bash
curl -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Write unit tests","description":"Cover CRUD and auth edge cases","priority":"high"}'
```

Sample `201 Created` response:

```json
{
  "data": {
    "id": "8e31d198-9c19-4c97-9498-1f90f45e78c5",
    "title": "Write unit tests",
    "description": "Cover CRUD and auth edge cases",
    "completed": false,
    "priority": "high",
    "ownerId": "c1f8c8a2-7b21-4d4a-942c-7d0c19e10e3f",
    "createdAt": "2026-12-10T18:30:00.000Z",
    "updatedAt": "2026-12-10T18:30:00.000Z"
  }
}
```

### 3. List tasks (filtered, sorted, paginated)

```bash
curl -s "http://localhost:3000/tasks?completed=false&priority=high,medium&sortBy=priority&order=desc&page=1&limit=5"
```

Sample `200 OK` response:

```json
{
  "data": [
    {
      "id": "8e31d198-9c19-4c97-9498-1f90f45e78c5",
      "title": "Write unit tests",
      "description": "Cover CRUD and auth edge cases",
      "completed": false,
      "priority": "high",
      "ownerId": "c1f8c8a2-7b21-4d4a-942c-7d0c19e10e3f",
      "createdAt": "2026-12-10T18:30:00.000Z",
      "updatedAt": "2026-12-10T18:30:00.000Z"
    }
  ],
  "meta": {
    "totalItems": 1,
    "totalPages": 1,
    "currentPage": 1,
    "limit": 5,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

### 4. Update & delete a task

```bash
curl -s -X PUT http://localhost:3000/tasks/<TASK_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Write unit tests","description":"All edge cases covered","completed":true,"priority":"medium"}'

curl -s -X DELETE http://localhost:3000/tasks/<TASK_ID> \
  -H "Authorization: Bearer $TOKEN"
```

### Error Format

All error responses (`400`, `401`, `403`, `404`, `409`, `429`, `500`) follow one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "6f3f6c68-2d73-4f59-8389-24a5851f71b2",
    "details": [
      { "field": "title", "message": "title cannot be empty" }
    ]
  }
}
```

See [APPROACH.md](./APPROACH.md) for architecture decisions and algorithm complexity analysis.
