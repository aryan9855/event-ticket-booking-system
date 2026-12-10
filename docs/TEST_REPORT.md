# Test & Coverage Report

## Backend (Jest + Supertest against PostgreSQL 16)
- **Test Suites:** 7 passed, 7 total
- **Tests:** 39 passed, 39 total
- **Coverage (`npm run test:coverage`):**
  - Statements: **91.42%**
  - Branches: **74.19%**
  - Functions: **98.50%**
  - Lines: **91.33%**

| Suite | Scope | Tests |
| :--- | :--- | :--- |
| `tests/health.test.ts` | `/api/health` & PostgreSQL connectivity | 1 |
| `tests/auth.test.ts` | Register, login, email normalization, role ignoring, validation | 8 |
| `tests/auth.middleware.test.ts` | JWT verification, admin guard, idempotent admin seed | 6 |
| `tests/events.test.ts` | Create event, unique `eventCode`, list upcoming | 6 |
| `tests/events.search.test.ts` | Combined AND search, IST date-only ranges, validation | 2 |
| `tests/events.mutations.test.ts` | Update (no seats), delete (409 with bookings), add-seats | 8 |
| `tests/bookings.test.ts` | Book, price snapshot, clock boundaries, concurrency (book & cancel) | 8 |

## Frontend (Vitest + React Testing Library)
- **Test Files:** 3 passed, 3 total
- **Tests:** 10 passed, 10 total

| Suite | Scope | Tests |
| :--- | :--- | :--- |
| `src/test/auth.test.tsx` | Login, register, token storage, error alerts | 3 |
| `src/test/events.test.tsx` | Loading/empty/error states, search, disabled states, booking modal | 4 |
| `src/test/bookings-admin.test.tsx` | My Bookings, cancel button visibility, Admin create, edit, delete & add-seats | 3 |
