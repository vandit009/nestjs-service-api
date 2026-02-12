# Service API (NestJS + TypeORM)

## Features
- Services with versions (service has many versions)
- CRUD endpoints: create, list (filter/sort/paginate), get by id, update, delete
- Unique service name enforced
- Filtering by name (exact or partial), version, and full-text description
- Validation via `class-validator` + global `ValidationPipe`
- JWT-based guard with role/permission checks on all routes

## Quick start
```bash
cp .env.example .env   # adjust DB and JWT settings
npm install
npm run start:dev
```

Env defaults (`.env.example`):
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_NAME=service_api
AUTH_ROLE=admin
AUTH_PERMISSIONS=services:read,services:write
JWT_SECRET=dev-secret
JWT_EXPIRES_IN=1h
```

## Auth
- All routes require `Authorization: Bearer <jwt>`.
- JWT payload must include `role` and `permissions` arrays matching route requirements:
  - Role: `admin`
  - Permissions: `services:read` for GETs, `services:write` for POST/PATCH/DELETE
- Token verification uses `JWT_SECRET`.

## API
- `POST /services` — create service + initial version  
  body: `{ name, description, version }`
- `GET /services` — list with filters  
  query: `page, limit, sortBy, order, name, exact_match, version, description`
- `GET /services/:id` — get single service (with versions)
- `PATCH /services/:id` — update name (if changed) and/or versions  
  - If version exists (case-insensitive), updates its description  
  - If not, adds a new version
- `DELETE /services/:id` — remove service

## Filtering notes
- `name`: exact if `exact_match=true`; otherwise matches exact or ILIKE partial.
- `version`: ILIKE partial on versions.version.
- `description`: PostgreSQL full-text search on versions.description.

## Tests
```
npm run test          # unit tests (6 suites, 31 tests)
ENABLE_E2E=true npm run test:e2e   # optional mocked supertest e2e (skipped by default in CI)
```
