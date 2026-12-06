# Room Booking App Assignment Plan

## 1. Goal

Extend the existing NestJS starter into a full-stack hourly room-booking application for the Week 3–4 assignment. Follow the customer-facing flow in the supplied Desk reference (room catalog, room details, booking form, login, and bookings list), while implementing real persistence and authorization in this project:

- **Backend:** NestJS, PostgreSQL with TypeORM, JWT authentication, role-based authorization, validation, Swagger, seed data, and Jest unit tests.
- **Frontend:** React + TypeScript customer and staff/admin experiences.
- **Operations:** Local development and full-stack startup through Docker Compose.
- **Process:** README documentation, focused pull requests, mentor review, and explicit AI-assisted-work disclosure.

Use simulated room, user, and booking data only; seed it into PostgreSQL so it persists and can be reset for demos. Bookings are hourly, matching the Desk reference's date, duration, and guest-count form. Do not copy its Vite mock API or in-memory storage: the React frontend must call this NestJS backend and send its real JWT.

## 2. Current Starting Point

The repository currently contains:

- NestJS backend with ESM and TypeScript.
- Existing modules for `auth`, `users`, `services`, `bookings`, `reviews`, and authorization policies.
- JWT access-token authentication already configured.
- The original starter's generic `USER` role has been replaced; the application and database use only `CUSTOMER`, `STAFF`, and `ADMIN`.
- Global validation and the `/api/v1` API prefix.
- In-memory services, users, and bookings; no PostgreSQL/TypeORM configuration, room entity, migration, or database seed yet.
- Vitest-based backend tests and coverage tooling; the assignment requires Jest, so migrate the backend test setup consistently.
- No React frontend or Docker Compose setup yet.

The Desk reference is a React/Vite learning app with a searchable room list, room cards and detail pages, an hourly booking form (date, hours, guests), login, protected booking history, and guest/staff views. Reuse that flow and separation of concerns as product/UI guidance; replace its mock API and in-memory demo behavior with the real NestJS API, database, and server-side authorization required here.

## 3. Product Scope

### Customer

- Register and log in.
- Browse available rooms.
- Search rooms by name or description and filter by capacity, amenities, hourly price, date, and availability.
- View room details, amenities, occupancy capacity, and hourly rate.
- After selecting a room and date, immediately see available start times for a default one-hour booking; customers can change the duration (1–8 hours) to refresh the available start times before choosing one.
- View personal booking history and booking details.
- Cancel a booking according to the cancellation policy and see any applicable fee.

### Staff

- Log in with staff permissions.
- Manage all rooms: create/update and maintain capacity, amenities, and hourly price.
- View and filter bookings.
- Confirm, reject, or cancel bookings.
- View simple reports: booking counts by status and by month.

### Admin

- Have staff capabilities.
- Manage all customer, staff, and admin accounts and roles where needed for the demo. All staff can manage all rooms.
- Seed at least one admin, staff, and customer account.

### Room-booking interpretation

The Desk reference is specifically a room-booking app, so this plan treats each room as the bookable service/resource and staff users as shared operators. All staff can manage the room inventory and bookings; admins manage accounts across all roles. A generic marketplace is out of scope.

## 4. Proposed Architecture

### Backend structure

Keep the current feature-module approach and evolve it into:

```text
backend/
  src/
    auth/
    users/
    rooms/
    bookings/
    reports/
    common/
      filters/
      guards/
      interceptors/
      types/
    database/
      entities/
      migrations/
      seeds/
```

The current repository may remain the backend root, with the React application added as `frontend/` unless a separate workspace structure becomes necessary.

### Frontend structure

```text
frontend/
  src/
    api/
    auth/
    components/
    layouts/
    pages/
      customer/
      staff/
    routes/
    types/
    hooks/
```

Use a shared API client that adds the JWT access token, handles unauthorized responses consistently, and exposes typed request/response models.

## 5. Data Model and Business Rules

Create TypeORM entities and PostgreSQL tables for:

- `User`: id, name, email/username, password hash, role, timestamps.
- `Room`: id, name, description, maximum guest capacity, amenities, hourly rate, timestamps.
- `Booking`: id, customer relation, room relation, start/end timestamps, guest count, status, subtotal, cancellation fee, cancellation reason, timestamps. Derive duration from `startAt` and `endAt`; the create/update request may accept a duration to calculate the end timestamp, but do not persist a duplicate duration field.

Use enums for:

- `Role`: `CUSTOMER`, `STAFF`, `ADMIN`.
- `BookingStatus`: `PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, optionally `COMPLETED`.

Business rules:

1. A customer selects a date, an available start time, a duration of 1–8 hours, and guest count. Compute `endAt = startAt + duration`; rooms operate daily from 08:00 to 22:00 Asia/Bangkok time, and bookings must start and finish within that window on the same day.
2. The API must reject dates/times in the past, validate guest count against room capacity, and calculate price from the room's hourly rate multiplied by duration. Availability lookup returns blocking reservation intervals overlapping the selected calendar date in Asia/Bangkok time.
3. A room cannot have two blocking bookings whose full date-and-time intervals overlap. Compare actual timestamps, not clock times alone. For a requested interval `[requestedStart, requestedEnd)` and existing interval `[existingStart, existingEnd)`, they overlap exactly when `existingStart < requestedEnd AND existingEnd > requestedStart`. Thus, for the same room on the same date, a booking from 08:00–10:00 rejects a request from 09:00–13:00; the same clock-time intervals on different dates are allowed. Bookings that meet exactly at an end/start boundary are also allowed.
4. Only `PENDING` and `CONFIRMED` bookings block availability. `REJECTED` and `CANCELLED` bookings do not.
5. Booking creation must perform the availability check and insert atomically, with a PostgreSQL-backed concurrency safeguard so simultaneous requests cannot both claim an overlapping interval.
6. Time ranges use an inclusive start and exclusive end so adjacent reservations do not conflict.
7. Only the booking owner can view or cancel their own booking; staff/admin can manage bookings according to role policy.
8. Assigned staff/admin can confirm or reject pending bookings and cancel bookings when appropriate.
9. The cancellation fee is 10% of the subtotal, rounded to the nearest cent. Staff/admin may adjust it, including waiving it to zero; do not apply time-based conditions.
10. Reports must count bookings using a documented status and date definition. Staff overview revenue is grouped by booking start month in Asia/Bangkok time and includes confirmed/completed booking subtotals plus cancellation fees for cancelled bookings; pending/rejected bookings are excluded. Clearly identify these figures as booking values, not verified payments received.

## 6. Backend Implementation Plan

### Phase 1 — Foundation and database

- Add `@nestjs/typeorm`, `typeorm`, and the PostgreSQL driver configuration.
- Create the initial TypeORM entities and SQL/database migration.
- Add a database module with connection configuration and clean shutdown handling.
- Replace in-memory booking data with TypeORM room and booking repositories.
- Add seed data for rooms, amenities, and demo users.
- Keep secrets and database URLs in environment variables; update `.env.example`.

### Phase 2 — Authentication and authorization

- Use only the assignment roles: `CUSTOMER`, `STAFF`, and `ADMIN`.
- Public registration always assigns `CUSTOMER` and does not accept a role from the request; staff/admin accounts are provisioned separately.
- Add registration with password hashing and duplicate-email validation.
- Keep JWT login and add a typed current-user flow.
- Add a reusable roles decorator/guard for role-restricted endpoints, alongside ownership policies for resource access.
- Add ownership policies for customer booking history/details/cancellation.
- Ensure staff/admin-only operations cannot be reached by customers.

### Phase 3 — Rooms and availability

- Keep generic `ServicesModule` separate and use the dedicated `RoomsModule` for the room catalog.
- Add room CRUD endpoints for staff/admin.
- Add public room list/detail endpoints.
- Add search, filtering, pagination, and sorting.
- Add a public, customer-accessible endpoint for a room and date (for example, `GET /rooms/:id/availability?date=YYYY-MM-DD`).
- Return the `PENDING` and `CONFIRMED` booking intervals that overlap the selected Asia/Bangkok calendar date, clipped to that date's boundaries. Rooms are open every day from 08:00 to 22:00 Asia/Bangkok time; the availability display marks hours outside this window as closed.
- Ensure all staff users can manage rooms, rates, amenities, and capacity; admins can manage accounts across all roles. The booking API must reject intervals outside the 08:00–22:00 operating window or crossing the local calendar day.

### Phase 4 — Booking workflow

- Add customer booking creation and personal booking-history endpoints.
- Match the Desk reference booking flow: select a room and date, immediately load and display available start times for the default one-hour duration, then allow duration selection to refresh those times; choose an available start time and guest count, and show server-side validation and booking status.
- Enforce the 08:00–22:00 Asia/Bangkok operating window in booking creation and schedule updates.
- Implement transactional overlap checks using the requested start time and duration-derived end time. Use the same half-open interval rule for availability lookup and booking creation.
- Add a PostgreSQL-level concurrency safeguard (for example, an exclusion constraint on the room and timestamp range in a migration) so overlapping inserts cannot bypass the service check under concurrent requests.
- Add staff endpoints for booking lists and status transitions.
- Add staff booking management actions to edit room, schedule, duration, guest count, subtotal, and cancellation fee; keep status changes on the existing confirm/reject/cancel actions.
- Enforce valid status transitions:
  - `PENDING -> CONFIRMED`
  - `PENDING -> REJECTED`
  - `PENDING/CONFIRMED -> CANCELLED` when policy permits
- Automatically transition unconfirmed pending bookings to `CANCELLED` at/after their start time with no cancellation fee; do not allow staff decisions after the scheduled start.
- Implement cancellation-fee calculation and persist the fee.
- Return consistent DTOs and avoid exposing password hashes or internal fields.

### Phase 5 — Validation, errors, and API documentation

- Use DTO validation for every write endpoint and query validation for filters/pagination.
- Add a consistent error response shape containing status, message, error code where useful, and timestamp/path.
- Map known database/TypeORM errors to appropriate HTTP responses without hiding unexpected errors.
- Add Swagger decorators, tags, authentication documentation, DTO schemas, and response examples.
- Document API conventions and seeded demo credentials in the README without committing real secrets.

### Phase 6 — Reporting

- Add staff/admin report endpoints for:
  - Booking totals grouped by status.
  - Monthly booking totals for a selected date range.
- Validate date ranges and role permissions.
- Return chart-friendly data with stable field names.

## 7. Frontend Implementation Plan

### Shared application foundation

- Create the React + TypeScript app under `frontend/`.
- Add routing, environment-based API URL configuration, and a typed API client.
- Implement login state, protected routes, logout, and token handling.
- Add loading, empty, validation, and API-error states.
- Keep customer and staff navigation visibly separated by role.

### Customer pages

- Keep the room catalog and room details publicly browseable; open the catalog at `/` for guests. Protect booking actions and history, sending unauthenticated visitors to sign in and returning them to the requested page afterward.
- Room list page with a searchable room-card grid and filters. Selecting a room and date (manually or from a calendar picker) displays an hourly availability bar showing occupied and available one-hour start times, with closed hours outside 08:00–22:00 grayed out.
- Room detail page with description, amenities, capacity, and hourly rate.
- Reservation form with a date control that immediately loads available start-time options for a default one-hour booking; include duration selection, guest count, subtotal, policy notice, loading/empty/error states, validation, and submission feedback. Refresh options when the date or duration changes and prevent selection of unavailable times.
- Protected booking history page with customer-owned bookings, status, and details; staff can access the all-bookings view.
- Booking detail/cancellation flow showing cancellation policy and calculated fee. Customers with a non-zero cancellation fee proceed through checkout before cancellation; zero-fee cancellations skip checkout.
- Reservation checkout appears before booking creation, with a demo QR scan that must be acknowledged by a second device before confirmation is enabled. Create the booking as `PENDING` only after the customer confirms; do not create or hold a booking while checkout is open. The scan does not verify or process payment, and scan sessions expire after five minutes.
- Customer account page to update profile details/password or delete their account.
- Login and registration pages; after login, return the user to the page that required authentication.

### Staff/admin pages

- Dashboard with status and monthly booking reports.
- Staff room-management table with search, create/edit form, and delete confirmation; room records include name, description, capacity, amenities, and hourly rate.
- Manage room rates, amenities, and capacity through room CRUD; room availability is determined by pending and confirmed bookings.
- Staff booking-management table with search, room and status filters, and confirm/reject/cancel actions.
- Staff profile page to update personal details/password or delete their account.
- Admin-only account manager for customers, staff, and administrators, with search and role filters, create/edit tools, role changes, and protected deletion.

### Frontend quality

- Use typed models matching the Swagger contract.
- Disable booking submission while a request is in progress.
- Treat displayed availability as a current snapshot: recheck on the server when creating the booking and clearly report if another customer books the slot first.
- Never trust client-side availability as the final check; display server errors clearly.
- Submit reservation and cancellation API requests only after checkout confirmation. Keep checkout frontend-only and payment-provider agnostic; use existing APIs and do not represent checkout confirmation as a real or recorded payment.
- Make the essential flows usable on desktop and mobile screen widths.

## 8. Testing Strategy

### Backend unit tests

Add focused tests for:

- Registration, login, invalid credentials, and role assignment.
- Room/rate/capacity validation and authorization.
- Hourly price calculation and booking duration validation.
- Booking rejection for intersecting intervals on the same room, including the 8:00–10:00 existing / 9:00–13:00 requested case.
- Same clock-time intervals on different dates do not conflict.
- Adjacent intervals allowed; rejected/cancelled bookings do not block availability.
- Availability endpoint returns only blocking booked intervals that overlap the requested date, including intervals crossing midnight clipped to the selected date.
- Concurrent booking attempts for overlapping periods allow at most one blocking booking to be created.
- All-day booking availability lookup and room capacity enforcement.
- Ownership checks and staff/admin status transitions.
- Cancellation policy and fee calculation.
- Report grouping by status and month.

The assignment explicitly requires Jest for backend unit tests. The backend uses Jest consistently (including e2e tests); `npm test` runs unit tests and `npm run test:e2e` runs e2e tests. `npm run test:cov` collects coverage from backend service files and enforces at least **60% aggregate statements, branches, functions, and lines**. Do not mix backend test runners. Frontend tests may use the frontend's chosen runner.

### Integration/e2e checks

- [x] Run migrations and seed data against a dedicated test database.
- [x] Verify registration/login and JWT-protected endpoints.
- [x] Verify customer booking creation, booking history, and ownership checks through HTTP.
- [x] Component-test selecting a room/date, changing duration to verify available-time controls refresh, and ensuring closed hours are hidden; backend HTTP tests separately cover availability responses.
- [x] Verify the API rejects booking/rescheduling outside 08:00–22:00 Asia/Bangkok time.
- [x] Verify staff booking status changes and role restrictions.
- [x] Verify same-room overlaps are rejected (including 08:00–10:00 vs 09:00–13:00), same clock times on different dates and adjacent intervals are allowed, and rejected/cancelled bookings no longer block availability.
- [x] Verify availability returns only blocking intervals and clips intervals crossing midnight to the selected date.
- [x] Verify concurrent overlapping requests cannot both create a blocking booking.

`npm run test:e2e` runs the implemented Jest HTTP integration tests. It requires `TEST_DATABASE_URL` and `TEST_DEMO_PASSWORD`, applies migrations, seeds the dedicated test database, then starts the Nest application. Database names must include a separate `test` segment to prevent running setup against the development database.

### Frontend checks

- [x] Test the API client bearer-token and 401 authentication behavior.
- [x] Test protected-route behavior for anonymous users, customers, staff, and admins.
- [x] Test reservation availability updates, customer password-change validation, and staff room-form validation/submission.
- [x] Test that checkout requires an acknowledged demo QR scan before reservation creation or fee-based cancellation, zero-fee cancellations skip checkout, and reservation conflicts return customers to time selection.
- [x] Run frontend type-check, lint, and production build.

## 9. Docker and Local Development

- [x] Add `docker-compose.yml` with `db`, `backend`, and `frontend` development services.
- [x] Add a PostgreSQL persistent volume and health check.
- [x] Apply pending migrations before the backend starts serving requests.
- [x] Document the explicitly invoked, repeatable local development seed command.
- [x] Configure the frontend development proxy to reach the backend service.
- [x] Add `.dockerignore` files and development/production Dockerfile targets, plus a production Compose configuration.

Document both workflows:

```bash
# Full stack
docker compose up --build

# Backend local development
npm install
npm run start:dev

# Backend Jest tests and service coverage
npm run test
npm run test:cov

# Frontend local development
cd frontend
npm install
npm run dev
```

Run the backend commands from the repository root and the frontend commands from `frontend/`. The README must document environment setup, database migration and repeatable seed commands, demo credentials, Swagger URL, backend and frontend local startup, tests/coverage, and Docker Compose startup. Replace these illustrative commands with the final scripts when implementation is complete.

## 10. Two-Week Execution Schedule

### Week 3

1. Confirm scope, roles, cancellation policy, and API response conventions.
2. Set up PostgreSQL/TypeORM, entities, migration, seed, and environment configuration.
3. Complete registration/login and role/ownership authorization.
4. Implement room management, availability, and public search APIs.
5. Implement hourly bookings with transactional overlap protection and capacity checks.
6. Add backend unit tests alongside each feature and verify initial coverage.

### Week 4

1. Implement staff booking workflow and reports.
2. Implement customer frontend pages and authenticated booking flow.
3. Implement staff/admin management pages.
4. Add Docker Compose and verify a clean startup from an empty database.
5. Complete Swagger, README, test coverage, lint, type-check, and build verification.
6. Prepare focused PRs for mentor review, address feedback, and perform a final demo rehearsal.

## 11. Pull Request and AI-Assisted Work Process

Use small, reviewable PRs such as:

1. Database schema, migration, seed, and infrastructure.
2. Authentication, roles, and authorization.
3. Room management, rates, and availability.
4. Booking workflow, cancellation policy, and reports.
5. Frontend customer experience.
6. Frontend staff/admin experience.
7. Docker, README, tests, and final hardening.

Each PR must include:

- Scope and implementation summary.
- API/UI behavior demonstrated.
- Tests and commands run, including coverage results.
- Known limitations or follow-up work.
- A clear section describing which parts were generated or assisted by an AI coding tool and how they were manually reviewed, tested, and corrected.

Do not merge until mentor feedback has been addressed or explicitly documented.

## 12. Definition of Done

- [ ] Customer can register, log in, browse/search rooms, view details, choose a date and see booked intervals, choose a non-overlapping start time and duration, request the booking with guest count, view history, and cancel according to policy. Reservation creation and non-zero-fee customer cancellation require an acknowledged demo QR scan before confirmation; zero-fee cancellations skip checkout. The scan does not verify or process payment.
- [ ] All staff can manage rooms, rates, amenities, capacity, and booking statuses; admins can manage customer, staff, and admin accounts.
- [ ] Admin and staff/customer permissions are enforced server-side.
- [ ] JWT authentication works for protected API and frontend routes.
- [ ] PostgreSQL persistence, database migration, and repeatable seed data are available.
- [ ] A same-room booking from 08:00–10:00 prevents a 09:00–13:00 booking on the same date, but the same clock times on different dates are allowed; adjacent intervals are allowed, and the database prevents overlapping concurrent inserts.
- [ ] Cancellation fees are calculated and displayed consistently.
- [ ] Swagger documents the public API.
- [ ] Backend errors and validation responses use one documented format.
- [ ] Backend service test coverage is at least 60%.
- [ ] Frontend lint/type-check/build pass.
- [x] `docker compose up --build` runs the full application with the database.
- [ ] README explains setup, environment variables, demo accounts, scripts, API access, testing, and Docker usage.
- [ ] PRs contain mentor review and AI-assisted-work disclosure.

## 13. Risks and Mitigations

| Risk                                                           | Mitigation                                                                                                                                                                               |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Concurrent overlapping reservations                            | Enforce overlap checks on half-open start/end intervals and add a PostgreSQL constraint or equivalent concurrency-safe mechanism; test overlapping, adjacent, and simultaneous requests. |
| Scope becomes too large                                        | Prioritize the required customer booking flow and staff workflow before optional UI polish.                                                                                              |
| Role rules diverge between frontend and backend                | Treat backend guards/policies as authoritative and add role-specific integration tests.                                                                                                  |
| Docker works only on one machine                               | Use environment variables, health checks, documented ports, and test from a clean setup.                                                                                                 |
| Test coverage reaches 60% without meaningful behavior coverage | Focus tests on business rules and failure paths, not only controllers or trivial accessors.                                                                                              |
| AI-generated code hides incorrect assumptions                  | Review every generated change, run targeted tests, inspect migrations, and disclose AI assistance in each relevant PR.                                                                   |
