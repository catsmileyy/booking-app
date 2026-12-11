# Roomfolk Room Booking

A full-stack room-booking application with a NestJS API, React frontend, and PostgreSQL database.

## Run locally

Docker Desktop with Docker Compose v2 is the easiest way to run the full app. Node.js 22 and npm are only required for the optional direct-development setup below.

### Full-stack Docker Compose

From the repository root, copy the example environment file if you do not already have a `.env`:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and replace the placeholder values for `POSTGRES_PASSWORD` and `JWT_SECRET`. `DOCKER_DATABASE_URL` must use the same database password, the Compose service hostname `db`, and port `5432`; URL-encode reserved characters in the URL password. The database is exposed to your computer on port `5435` by default. To load sample rooms and accounts, also set a strong `DEMO_PASSWORD` (at least 8 characters, including uppercase and lowercase letters, a number, and a special character).

Build and start the database, API, and frontend with the Windows helper. It selects the active default-route IPv4 address and gives that address to the QR generator, avoiding ambiguous `.local` resolution when the computer has multiple network adapters:

```powershell
.\scripts\start-local.ps1
docker compose ps
```

Wait until the backend is healthy, then seed the sample data:

```powershell
docker compose exec backend npm run seed:docker
```

Open the frontend at `http://localhost:5173` and the API documentation at `http://localhost:3000/api/v1/docs`. The backend automatically applies pending migrations before starting. If either host port is already in use, set `FRONTEND_PORT` and/or `API_PORT` in `.env` and use those ports in the URLs. Stop the stack with `docker compose down`; this preserves the database volume. `docker compose down -v` also removes the database and all its data.

The seed command can be rerun: it resets the sample users' passwords to the current `DEMO_PASSWORD` but does not clear bookings or other application data. Demo usernames are `demo.customer`, `demo.staff`, and `demo.admin`; all use the local `DEMO_PASSWORD`.

When frontend dependencies change while the Compose stack is already running, sync the persistent frontend `node_modules` volume and restart Vite:

```powershell
docker compose exec frontend npm ci
docker compose restart frontend
```

For QR scanning from a phone, connect both devices to the same Wi-Fi network and start the stack with `.\scripts\start-local.ps1`. The helper selects the active IPv4 default route, so run it again and reload checkout after switching networks to generate a QR with the new address. If you need a specific reachable address, pass it explicitly, for example `.\scripts\start-local.ps1 -ScanBaseUrl http://192.168.1.20:5173`. Guest Wi-Fi or client isolation may still block connections between devices. When running Vite directly outside Docker, set `VITE_CHECKOUT_SCAN_HOSTNAME` or `VITE_CHECKOUT_SCAN_BASE_URL` in `frontend/.env`.

To run the production Dockerfile targets locally instead, use `docker compose -f docker-compose.prod.yml up --build -d`. This serves the frontend at `http://localhost:8080`, proxies API requests to the backend, and uses a separate persistent database volume. It also applies migrations on backend startup, but does not seed demo data. Configure real secrets through a secure deployment secret manager rather than committing them to `.env`.

`ADMIN_USERNAME` and `ADMIN_PASSWORD` are optional; set both in `.env` only if you want an admin account created at application startup. Never commit `.env` or real credentials.

## Run API and frontend directly

This option requires Node.js 22, npm, and a reachable PostgreSQL database. If you do not already have a root `.env`, create one from `.env.example`:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `DATABASE_URL` to your database and set a unique `JWT_SECRET`. For a local PostgreSQL container on port `5434`, the example `DATABASE_URL` in `.env.example` is already formatted for that port. The migration user must be allowed to create the PostgreSQL `btree_gist` extension.

If you need a local database, start one with Docker:

```powershell
docker run --name room-booking `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=replace-with-your-postgres-password `
  -e POSTGRES_DB=room-booking `
  -p 5434:5432 `
  -v room-booking-data:/var/lib/postgresql/data `
  -d postgres:17
```

Use the same password in `DATABASE_URL`; URL-encode it if it contains reserved URL characters. In a terminal at the repository root, install dependencies, apply migrations, optionally seed the sample data, and start the API:

```powershell
npm ci
npm run migration:run
npm run start:dev
```

To load sample rooms and accounts, set a strong `DEMO_PASSWORD` in `.env` and run `npm run seed` after migrations. It creates `demo.customer`, `demo.staff`, and `demo.admin` accounts, all using that password. The seed can be rerun and resets those users' passwords, but does not clear bookings or other application data. Use it only with a development database.

In a second terminal, start the frontend:

```powershell
Set-Location frontend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run dev
```

The frontend is at `http://localhost:5173`, and the API's Swagger documentation is at `http://localhost:3000/api/v1/docs`. Vite proxies `/api/v1` to `http://localhost:3000` by default; set `ROOM_BOOKING_API_PROXY_TARGET` in `frontend/.env` to change the proxy target.

## Tests

Run backend unit tests and frontend component tests from their respective directories:

```powershell
npm test
```

```powershell
Set-Location frontend
npm test
```

The backend e2e tests require a dedicated PostgreSQL database whose name contains a distinct `test` segment. For a database container created with the command above, create it once and run the suite from the repository root:

```powershell
docker exec room-booking createdb -U postgres room-booking-test
$env:TEST_DATABASE_URL = "postgresql://postgres:your-password@localhost:5434/room-booking-test"
$env:TEST_DEMO_PASSWORD = "UseYourOwnStrongTestPassword1!"
npm run test:e2e
```

The e2e command applies migrations and seeds demo data in that separate test database; it refuses to prepare a database without a distinct `test` segment. Do not point it at a database containing data you need to keep. Frontend tests use Vitest and jsdom; verify frontend changes with `npm run build` and `npm run lint` from `frontend/`.

## Room and booking API

Interactive OpenAPI documentation is available at `http://localhost:3000/api/v1/docs`, with the JSON document at `http://localhost:3000/api/v1/docs-json`. Use **Authorize** in Swagger UI to provide the JWT access token returned by `POST /api/v1/auth/login`; enter the token value without adding the `Bearer ` prefix. Protected operations identify their role requirements in their descriptions.

All routes use the `/api/v1` prefix. Send and receive JSON for request and response bodies. DTO validation applies to write bodies and query parameters; invalid values and unexpected body properties are rejected. Protected endpoints require the JWT Bearer token from login, with the role restrictions shown in Swagger.

Errors use a consistent JSON response containing the HTTP `status`, a `message` (a string or an array for validation errors), an ISO `timestamp`, and the request `path`. An `errorCode` is included for common client errors and may be more specific when provided by the endpoint. Unexpected server errors return a generic message; details are logged server-side.

Known PostgreSQL constraints are translated into client-safe errors: duplicate usernames/emails and overlapping bookings return `409 Conflict`; deleting rooms or users still referenced by bookings returns `409 Conflict`; stale booking room/customer references return `404 Not Found`; and known database check-constraint violations return `400 Bad Request`. Unrecognized TypeORM/database errors are not translated and remain logged as generic `500 Internal Server Error` responses.

```json
{
  "status": 409,
  "message": "This room is no longer available for the selected time.",
  "errorCode": "CONFLICT",
  "timestamp": "2030-06-15T02:00:00.000Z",
  "path": "/api/v1/bookings"
}
```

- `GET /rooms` and `GET /rooms/:id` are public. `GET /rooms` returns all rooms as a list in ascending ID order, with no filters, pagination, or client-selected sorting. `GET /rooms/filter` applies optional `search`, `minCapacity`, `maxCapacity`, `minHourlyRate`, `maxHourlyRate`, and `amenity` filters, plus `page`, `pageSize`, `sortBy` (`name`, `capacity`, `hourlyRate`, `createdAt`), and `sortOrder` (`ASC` or `DESC`). Filter conditions are combined with AND; `search` matches either the room name or description. The filter endpoint returns `data`, `page`, `pageSize`, `total`, and `totalPages`.
- `GET /rooms/:id/availability?date=YYYY-MM-DD` is public and returns booked intervals that overlap that calendar date in Asia/Bangkok time.
- Staff and admins can create rooms with `POST /rooms`, replace them with `PUT /rooms/:id`, update fields with `PATCH /rooms/:id`, and delete them with `DELETE /rooms/:id`. Rooms with booking history cannot be deleted.
- User, service, review, room, and booking IDs are sequential integers. Supply `roomId` as a number when creating a booking.
- `POST /users/register` creates a customer account from a name, username, email, and password; `POST /auth/login` returns an authentication token using the username.
- Admins can list all account roles with `GET /users/accounts` (ordered by ID ascending), or filter by role with `GET /users/accounts?role=CUSTOMER`, `?role=STAFF`, or `?role=ADMIN`. Create customer, staff, or admin accounts with `POST /users/accounts` (including a `role`), and update account details, passwords, or roles with `PATCH /users/accounts/:id`. The last admin cannot be demoted or deleted, and admins cannot delete their own account. `DELETE /users/accounts/:id` removes an account; a customer referenced by booking history cannot be deleted.
- Public registration remains restricted to customer accounts. Any authenticated customer, staff member, or admin can view their own profile with `GET /users/me`. Customers can update or delete their own account with `PATCH/DELETE /users/customers/me`; staff can do the same with `PATCH/DELETE /users/staff/me`. These self-service routes do not accept role changes or account IDs, so users cannot access or modify other accounts.
- Booking endpoints require authentication. `GET /bookings` returns a customer's own bookings or all bookings for staff/admin; `GET /bookings/:id` applies the same ownership rule. Create one with `POST /bookings` and a JSON body containing `roomId`, `startAt`, `durationHours` (1–8), and `guestCount`. The API uses `durationHours` to calculate `endAt`; a PostgreSQL trigger calculates the subtotal from the room rate and timestamp interval, then sets the cancellation fee to 10% of the subtotal. The database stores the start and end timestamps, not a duplicate duration column. Direct SQL inserts can omit `subtotal` and `cancellation_fee`; the trigger calculates them. `startAt` must be an ISO 8601 timestamp with a timezone, for example `2030-06-15T09:00:00+07:00`. The API accepts bookings only when the full interval falls between 08:00 and 22:00 Asia/Bangkok time on one calendar day, and applies the same rule to schedule updates. Booking responses use a limited customer/room projection and omit password, email, and other account internals.
- Staff and admins can get booking counts grouped by status with `GET /bookings/reports/status-counts`. The response always includes every status in stable order, with a count of zero when no bookings currently have that status.
- Staff and admins can get monthly booking counts and revenue with `GET /bookings/reports/monthly-counts?startDate=2030-01-01&endDate=2030-12-31`. Both `YYYY-MM-DD` dates are inclusive, and `endDate` must not precede `startDate`. All bookings are counted by their `startAt` month in Asia/Bangkok time. Revenue uses the subtotal for confirmed/completed bookings and the cancellation fee for cancelled bookings; pending and rejected bookings are excluded. The response uses `{month, count, revenue}` fields, where `revenue` is a decimal string, and includes every month in the range with zero values where applicable. These amounts are derived from booking values and do not verify payment collection.
- New bookings receive a cancellation fee of 10% of the subtotal, rounded to the nearest cent. Staff and admins can waive or adjust it with `PATCH /bookings/:id/cancellation-fee` and `{"cancellationFee":0}`; customers cannot change it.
- Cancel a pending or confirmed booking with `PATCH /bookings/:id/cancel`; customers can cancel their own bookings, while staff/admins can cancel any. This marks the booking `CANCELLED` rather than deleting it.
- The customer frontend shows a checkout screen with a QR before submitting a reservation or cancelling with a non-zero fee. Scanning the QR from a second device acknowledges the checkout and automatically submits it on the original device; the scan does not verify or process a payment. Zero-fee cancellations skip checkout. Scan sessions expire after five minutes and are held in backend memory, so they are intended for a single development server only.
- Staff and admins can edit a booking’s room, start time, duration, guest count, subtotal, and cancellation fee with `PATCH /bookings/:id`. The server validates room capacity, operating hours, future schedule changes, and overlapping reservations; manual amount values can be entered in the edit form. Booking status is not editable through this form.
- Staff and admins can decide a pending booking with `PATCH /bookings/:id/status` and `{"status":"CONFIRMED"}` or `{"status":"REJECTED"}`. Other status transitions are rejected; cancellation remains on the dedicated endpoint.
- Staff decisions must happen before the booking start time. Pending bookings that reach their start time without confirmation are automatically marked `CANCELLED` with a zero cancellation fee; a scheduled job checks for these bookings every minute. Confirmed bookings are automatically marked `COMPLETED` after their end time passes. Completed bookings no longer block room availability.
- Booking creation and rescheduling check the requested half-open interval inside a database transaction. The PostgreSQL exclusion constraint remains the concurrency safeguard if simultaneous requests both pass the check.
- The database rejects overlapping pending or confirmed bookings for the same room and returns a conflict response. Adjacent bookings and bookings on different dates are allowed.

## Observability

The API is instrumented with [NestJS Observe](https://observe.nestjs.com). Connecting an Observe account is optional for local development; `npx @nestjs/observe link` configures the app keys in `.env`.
