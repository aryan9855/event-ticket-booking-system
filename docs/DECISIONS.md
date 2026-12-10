# Architectural & Product Decisions

This document records design decisions made where `REQUIREMENTS.md` left room for interpretation, along with the considered alternatives and trade-offs.

---

## 1. Authentication on Event Read Endpoints (`GET /api/events`, `GET /api/events/search`)
- **Decision:** Require a valid JWT on all `/api/events*` endpoints (`401 Unauthorized` if missing or invalid). Mutations (`POST`, `PUT`, `DELETE`, `add-seats`) require `ADMIN` role (`403 Forbidden` otherwise).
- **Options Considered:**
  1. Require JWT on all `/api/events*` endpoints (chosen).
  2. Allow unauthenticated `GET /api/events` and `GET /api/events/search`.
- **Trade-offs:** Matches `REQUIREMENTS.md` grouping under `Events (Protected)` strictly. The frontend prompts unauthenticated users to log in or register before viewing the dashboard, which is slightly less frictionless for casual browsing but guarantees zero ambiguity on API authorization tests.

## 2. Deleting an Event with Existing Bookings (`DELETE /api/events/:id`)
- **Decision:** Reject deletion with `409 Conflict` if the event has any associated booking records.
- **Options Considered:**
  1. Reject with `409 Conflict` (chosen).
  2. Soft-delete events (`deletedAt`).
  3. Cascade-delete bookings.
- **Trade-offs:** Preserves referential integrity and user booking history without adding soft-delete filtering to every query. Admins cannot hard-delete events that already have ticket history.

## 3. Event Date Validation on Create & Update
- **Decision:** Reject past `dateTime` values on `POST /api/events` and `PUT /api/events/:id` (`400 Bad Request`).
- **Options Considered:**
  1. Reject past `dateTime` on API mutations (chosen).
  2. Allow creating past events via API.
- **Trade-offs:** Prevents accidental creation of unbookable past events in production. Integration tests that verify booking/cancellation rejection on past events seed past events directly via Prisma.

## 4. Price, Seat Bounds & Seat Immutability on `PUT`
- **Decision:**
  - `ticketPricePaise` is an integer in `[0, 100_000_000]` (up to ₹10,00,000), allowing free events (`0`).
  - `seatsAvailable` on creation is an integer in `[0, 1_000_000]`.
  - `add-seats` accepts an integer in `[1, 1_000_000]`.
  - `PUT /api/events/:id` cannot modify `seatsAvailable` (rejected or ignored; seat counts change only via `book`, `cancel`, and `add-seats`).
- **Trade-offs:** Upper bounds prevent 32-bit integer overflow on `ticketPricePaise * tickets`. Disallowing `seatsAvailable` in `PUT` prevents race conditions where an admin edit accidentally overwrites concurrent bookings.

## 5. Event Category Enum
- **Decision:** Restrict `category` to a strict enum: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `OTHER`.
- **Options Considered:**
  1. Strict enum (chosen).
  2. Free-form string.
- **Trade-offs:** Guarantees consistent filtering and UI badges across backend and frontend; adding a new category requires a schema/validation update.

## 6. Normalization of Emails & Event Codes
- **Decision:** Trim whitespace and normalize `email` and `eventCode` case-insensitively (lowercased for emails, uppercased or case-insensitive unique check for event codes) before storage and lookup.
- **Trade-offs:** Prevents duplicate accounts (`User@Example.com` vs `user@example.com`) and duplicate event codes (`evt-1` vs `EVT-1`) at the database level.

## 7. Search Semantics (`GET /api/events/search`)
- **Decision:**
  - Combine all provided query parameters with `AND`.
  - Restrict results to upcoming events (`dateTime > now`).
  - `name` and `venue` use case-insensitive substring matching; `category` uses exact enum match.
  - `dateFrom`, `dateTo`, `minPrice`, `maxPrice` are inclusive ranges.
  - Date-only strings (`YYYY-MM-DD`) in `dateFrom` / `dateTo` are interpreted in IST (`UTC+05:30`), with `dateTo` covering the entire day (`23:59:59.999+05:30`) converted to UTC for querying.
- **Trade-offs:** Aligns with Indian user expectations for date pickers while keeping all database storage and API timestamps in UTC.

## 8. Money, Timestamps & Client-Sent Role
- **Decision:** Store money as integer paise (`Int`), store all timestamps in UTC, and ignore any `role` field sent in registration payloads (always assign `USER`). Admins are created only via a seed script reading credentials from environment variables.
- **Trade-offs:** Eliminates floating-point rounding errors and privilege-escalation vectors.
